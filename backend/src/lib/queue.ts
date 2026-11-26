import Barber from '../models/Barber';
import Booking from '../models/Booking';
import Service from '../models/Service';
import User from '../models/User';
import {
  calculatePriorityScore,
  rebalanceQueue,
  type QueueCustomer,
  FAIRNESS_THRESHOLD_MINUTES,
} from './priority';

export type BookingStatus = "pending" | "active" | "serving" | "completed" | "cancelled" | "waitlisted" | "no-show";

export const PRIORITY_APPOINTMENT = 25;
export const PRIORITY_WALKIN = 0;
export const CANCELLATION_PENALTY_MINUTES = 20;
export const MAX_PENALTY_POINTS = 3;

export { FAIRNESS_THRESHOLD_MINUTES };

export interface TimelineItem {
  id: string;
  bookingType: "walkin" | "appointment";
  status: string;
  scheduledAt?: Date;
  durationMinutes: number;
  projectedStartTime: Date;
  projectedEndTime: Date;
  estimatedWaitMinutes: number;
  position: number;
  guestName?: string | null;
}

// ---- Predictive Timeline Engine ----
export async function buildBarberTimeline(barberId: string): Promise<{
  serving: any | null;
  timeline: TimelineItem[];
  nextAvailableTime: Date;
}> {
  const barber = await Barber.findById(barberId);
  const avgTime = barber?.avgServiceTime || 20;
  const now = new Date();

  // 1. Serving booking (in chair)
  const servingBooking = await Booking.findOne({
    barberId,
    status: "serving",
  });

  let chairFreeTime = new Date(now);

  if (servingBooking) {
    let duration = avgTime;
    if (servingBooking.serviceId) {
      const svc = await Service.findById(servingBooking.serviceId);
      if (svc?.durationMinutes) duration = svc.durationMinutes;
    }
    let elapsed = 0;
    if (servingBooking.servedAt) {
      elapsed = Math.floor((now.getTime() - new Date(servingBooking.servedAt).getTime()) / 60000);
    } else {
      elapsed = Math.floor(duration / 2);
    }
    const remaining = Math.max(2, duration - elapsed);
    chairFreeTime = new Date(now.getTime() + remaining * 60000);
  }

  // 2. Active bookings (waiting in shop or checked-in appointments)
  const activeBookings = await Booking.find({
    barberId,
    status: "active",
  });

  const queueCustomers: QueueCustomer[] = await Promise.all(
    activeBookings.map(toQueueCustomer)
  );
  const sortedActiveCustomers = rebalanceQueue(queueCustomers);

  const sortedActiveBookings: Array<{ booking: any; durationMinutes: number }> = [];
  for (const c of sortedActiveCustomers) {
    const b = activeBookings.find(ab => ab._id.toString() === c.id);
    if (b) {
      sortedActiveBookings.push({
        booking: b,
        durationMinutes: c.serviceTime,
      });
    }
  }

  // 3. Today's remaining pending appointments
  const endOfDay = new Date(now);
  endOfDay.setHours(23, 59, 59, 999);

  const pendingAppointments = await Booking.find({
    barberId,
    bookingType: "appointment",
    status: "pending",
    scheduledAt: { $gte: now, $lte: endOfDay },
  }).sort({ scheduledAt: 1 });

  const pendingWithDuration = await Promise.all(
    pendingAppointments.map(async (appt) => {
      let duration = avgTime;
      if (appt.serviceId) {
        const svc = await Service.findById(appt.serviceId);
        if (svc?.durationMinutes) duration = svc.durationMinutes;
      }
      return {
        booking: appt,
        durationMinutes: duration,
        scheduledAt: new Date(appt.scheduledAt!),
      };
    })
  );

  // 4. Interleave active customers and scheduled appointments fairly
  const timeline: TimelineItem[] = [];
  let currentTimeCursor = new Date(chairFreeTime);

  let activeIdx = 0;
  let apptIdx = 0;

  while (activeIdx < sortedActiveBookings.length || apptIdx < pendingWithDuration.length) {
    const nextActive = activeIdx < sortedActiveBookings.length ? sortedActiveBookings[activeIdx] : null;
    const nextAppt = apptIdx < pendingWithDuration.length ? pendingWithDuration[apptIdx] : null;

    if (nextActive && !nextAppt) {
      const start = new Date(currentTimeCursor);
      const end = new Date(start.getTime() + nextActive.durationMinutes * 60000);
      currentTimeCursor = end;
      timeline.push({
        id: nextActive.booking._id.toString(),
        bookingType: nextActive.booking.bookingType,
        status: nextActive.booking.status,
        durationMinutes: nextActive.durationMinutes,
        projectedStartTime: start,
        projectedEndTime: end,
        estimatedWaitMinutes: Math.max(0, Math.round((start.getTime() - now.getTime()) / 60000)),
        position: timeline.length + 1,
        guestName: nextActive.booking.guestName,
      });
      activeIdx++;
    } else if (!nextActive && nextAppt) {
      const start = new Date(Math.max(currentTimeCursor.getTime(), nextAppt.scheduledAt.getTime()));
      const end = new Date(start.getTime() + nextAppt.durationMinutes * 60000);
      currentTimeCursor = end;
      timeline.push({
        id: nextAppt.booking._id.toString(),
        bookingType: "appointment",
        status: nextAppt.booking.status,
        scheduledAt: nextAppt.scheduledAt,
        durationMinutes: nextAppt.durationMinutes,
        projectedStartTime: start,
        projectedEndTime: end,
        estimatedWaitMinutes: Math.max(0, Math.round((start.getTime() - now.getTime()) / 60000)),
        position: timeline.length + 1,
        guestName: nextAppt.booking.guestName,
      });
      apptIdx++;
    } else if (nextActive && nextAppt) {
      const potentialActiveEnd = new Date(currentTimeCursor.getTime() + nextActive.durationMinutes * 60000);
      // If the active customer can finish before or within 5 min of appointment slot, serve active first
      if (potentialActiveEnd.getTime() <= nextAppt.scheduledAt.getTime() + 5 * 60000) {
        const start = new Date(currentTimeCursor);
        currentTimeCursor = potentialActiveEnd;
        timeline.push({
          id: nextActive.booking._id.toString(),
          bookingType: nextActive.booking.bookingType,
          status: nextActive.booking.status,
          durationMinutes: nextActive.durationMinutes,
          projectedStartTime: start,
          projectedEndTime: potentialActiveEnd,
          estimatedWaitMinutes: Math.max(0, Math.round((start.getTime() - now.getTime()) / 60000)),
          position: timeline.length + 1,
          guestName: nextActive.booking.guestName,
        });
        activeIdx++;
      } else {
        // Active would delay appointment: schedule appointment in its reserved slot
        const start = new Date(Math.max(currentTimeCursor.getTime(), nextAppt.scheduledAt.getTime()));
        const end = new Date(start.getTime() + nextAppt.durationMinutes * 60000);
        currentTimeCursor = end;
        timeline.push({
          id: nextAppt.booking._id.toString(),
          bookingType: "appointment",
          status: nextAppt.booking.status,
          scheduledAt: nextAppt.scheduledAt,
          durationMinutes: nextAppt.durationMinutes,
          projectedStartTime: start,
          projectedEndTime: end,
          estimatedWaitMinutes: Math.max(0, Math.round((start.getTime() - now.getTime()) / 60000)),
          position: timeline.length + 1,
          guestName: nextAppt.booking.guestName,
        });
        apptIdx++;
      }
    }
  }

  return {
    serving: servingBooking,
    timeline,
    nextAvailableTime: currentTimeCursor,
  };
}

// ---- Wait Time ----
export async function calculateWaitTime(barberId: string): Promise<number> {
  const barber = await Barber.findById(barberId);
  if (!barber) return 0;

  const { nextAvailableTime } = await buildBarberTimeline(barberId);
  return Math.max(0, Math.round((nextAvailableTime.getTime() - Date.now()) / 60000));
}

export async function calculateNextAvailableSlot(barberId: string): Promise<Date> {
  const { nextAvailableTime } = await buildBarberTimeline(barberId);
  return nextAvailableTime;
}

export async function getActiveQueueCount(barberId: string): Promise<number> {
  const now = new Date();
  const endOfDay = new Date(now);
  endOfDay.setHours(23, 59, 59, 999);

  const count = await Booking.countDocuments({
    barberId,
    $or: [
      { status: { $in: ["active", "serving"] } },
      { status: "pending", bookingType: "appointment", scheduledAt: { $gte: now, $lte: endOfDay } }
    ],
  });
  return count;
}

// ---- Appointment Activation ----
export async function activateDueAppointments(barberId: string): Promise<void> {
  const now = new Date();
  const windowStart = new Date(now.getTime() - 60 * 60000);
  const windowEnd = new Date(now.getTime() + 15 * 60000);

  // 1. Activate pending appointments that are within 15 minutes of scheduled time or up to 60 minutes past
  const dueAppointments = await Booking.find({
    barberId,
    bookingType: "appointment",
    status: "pending",
    scheduledAt: { $gte: windowStart, $lte: windowEnd },
  });

  for (const appt of dueAppointments) {
    appt.status = "active";
    await appt.save();
  }

  // 2. Automatically mark unserved appointments older than 60 minutes as 'no-show'
  await Booking.updateMany(
    {
      barberId,
      bookingType: "appointment",
      status: { $in: ["pending", "active"] },
      scheduledAt: { $lt: windowStart },
    },
    { status: "no-show" }
  );
}

// ---- Priority Score Helpers ----
async function toQueueCustomer(booking: any): Promise<QueueCustomer> {
  let profit = 0;
  let serviceTime = 20;

  if (booking.serviceId) {
    const svc = await Service.findById(booking.serviceId);
    if (svc) {
      profit = svc.price ?? 0;
      serviceTime = svc.durationMinutes ?? 20;
    }
  }

  const rawArrival = booking.scheduledAt || booking.createdAt || new Date();
  const arrivalTime = rawArrival instanceof Date ? rawArrival : new Date(rawArrival);

  return {
    id: booking._id.toString(),
    arrivalTime,
    serviceTime,
    profit,
    isAppointment: booking.bookingType === "appointment",
    status: booking.status,
    priorityScore: booking.priority || 0,
  };
}

export async function updateBookingPriorityScore(bookingId: string): Promise<number> {
  const booking = await Booking.findById(bookingId);
  if (!booking) return 0;

  const customer = await toQueueCustomer(booking);
  const score = Math.round(calculatePriorityScore(customer));

  await Booking.findByIdAndUpdate(bookingId, { priority: score });
  return score;
}

export async function updatePriorityScores(barberId: string): Promise<void> {
  const activeBookings = await Booking.find({
    barberId,
    status: "active",
  });

  for (const booking of activeBookings) {
    const customer = await toQueueCustomer(booking);
    const score = Math.round(calculatePriorityScore(customer));
    await Booking.findByIdAndUpdate(booking._id, { priority: score });
  }
}

// ---- Queue Rebalancing ----
export async function recalculatePositions(barberId: string): Promise<void> {
  await activateDueAppointments(barberId);
  await updatePriorityScores(barberId);

  const { serving, timeline } = await buildBarberTimeline(barberId);

  // 1. Update position and estimated wait time for each customer in the timeline
  for (const item of timeline) {
    await Booking.findByIdAndUpdate(item.id, {
      position: item.position,
      estimatedWaitMinutes: item.estimatedWaitMinutes,
    });
  }

  // 2. Set serving to position 0
  if (serving) {
    await Booking.findByIdAndUpdate(serving._id, {
      position: 0,
      estimatedWaitMinutes: 0,
    });
  }

  // 3. Keep future appointments beyond today at position 0
  const now = new Date();
  const endOfDay = new Date(now);
  endOfDay.setHours(23, 59, 59, 999);

  await Booking.updateMany(
    {
      barberId,
      status: "pending",
      scheduledAt: { $gt: endOfDay },
    },
    { position: 0, estimatedWaitMinutes: 0 }
  );
}

// ---- Background Queue Scheduler ----
let schedulerInterval: NodeJS.Timeout | null = null;

export function startQueueScheduler(intervalMs = 60000) {
  if (schedulerInterval) return;
  schedulerInterval = setInterval(async () => {
    try {
      const barbers = await Barber.find();
      for (const barber of barbers) {
        await recalculatePositions(barber._id.toString());
      }
    } catch (err) {
      console.error("Queue scheduler error:", err);
    }
  }, intervalMs);
}

export async function applyStarvationPrevention(_barberId: string): Promise<void> {
  // No-op
}

// ---- Enrichment ----
export async function enrichBookingWithDetails(booking: any) {
  const customer = booking.customerId ? await User.findById(booking.customerId).select('-passwordHash') : null;
  const barber = await Barber.findById(booking.barberId);
  let service = null;

  if (booking.serviceId) {
    service = await Service.findById(booking.serviceId);
  }

  // Convert mongoose doc to plain object if necessary
  const bookingObj = booking.toObject ? booking.toObject() : booking;

  return {
    ...bookingObj,
    id: bookingObj._id, // map _id to id
    customer: customer ? { ...customer.toObject(), id: customer._id } : null,
    barber: barber ? { 
      ...barber.toObject(), 
      id: barber._id,
      nextAvailableSlot: await calculateNextAvailableSlot(booking.barberId.toString())
    } : null,
    service: service ? { ...service.toObject(), id: service._id } : null,
  };
}
