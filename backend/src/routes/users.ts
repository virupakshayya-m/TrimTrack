import { Router } from "express";
import User from "../models/User";
import Barber from "../models/Barber";
import Booking from "../models/Booking";
import { requireAuth, AuthRequest } from "../middlewares/auth";
import { recalculatePositions } from "../lib/queue";
import { emitQueueUpdated } from "../lib/socketio";

const router = Router();

router.get("/users", requireAuth as any, async (req: AuthRequest, res: any) => {
  if (req.user?.role !== "admin") {
    return res.status(403).json({ error: "Forbidden" });
  }

  const roleParam = req.query.role as string | undefined;
  const filter: any = {};
  if (roleParam) filter.role = roleParam;

  const users = await User.find(filter).select('-passwordHash').sort({ createdAt: -1 });
  const barbers = await Barber.find();
  const barberMap = new Map(barbers.map(b => [b.userId.toString(), b]));

  const result = users.map(u => {
    const barber = barberMap.get(u._id.toString());
    return {
      ...u.toObject(),
      id: u._id,
      barber: barber ? { ...barber.toObject(), id: barber._id } : null,
    };
  });

  res.json(result);
});

router.get("/users/:userId", requireAuth as any, async (req: AuthRequest, res: any) => {
  const userId = req.params.userId;
  const currentUserId = (req.user?._id || req.user?.id)?.toString();

  if (req.user?.role !== "admin" && currentUserId !== userId) {
    return res.status(403).json({ error: "Forbidden" });
  }

  const user = await User.findById(userId).select('-passwordHash');
  if (!user) {
    return res.status(404).json({ error: "User not found" });
  }

  const barber = await Barber.findOne({ userId });
  res.json({
    ...user.toObject(),
    id: user._id,
    barber: barber ? { ...barber.toObject(), id: barber._id } : null,
  });
});

router.patch("/users/:userId", requireAuth as any, async (req: AuthRequest, res: any) => {
  const userId = req.params.userId;
  const currentUserId = (req.user?._id || req.user?.id)?.toString();

  if (req.user?.role !== "admin" && currentUserId !== userId) {
    return res.status(403).json({ error: "Forbidden" });
  }

  const {
    name,
    phone,
    role,
    specialties,
    maxQueueSize,
    avgServiceTime,
    isAccepting,
    isPaused,
  } = req.body;

  const updateData: any = {};
  if (name) updateData.name = name;
  if (phone !== undefined) updateData.phone = phone;
  if (role && req.user?.role === "admin") updateData.role = role;

  const updatedUser = await User.findByIdAndUpdate(userId, updateData, { new: true }).select('-passwordHash');
  if (!updatedUser) {
    return res.status(404).json({ error: "User not found" });
  }

  // Update or synchronize associated Barber profile
  let barber = await Barber.findOne({ userId });
  if (barber) {
    if (name) barber.name = name;
    if (specialties !== undefined) barber.specialties = specialties;
    if (maxQueueSize !== undefined) barber.maxQueueSize = Number(maxQueueSize);
    if (avgServiceTime !== undefined) barber.avgServiceTime = Number(avgServiceTime);
    if (isAccepting !== undefined) barber.isAccepting = Boolean(isAccepting);
    if (isPaused !== undefined) barber.isPaused = Boolean(isPaused);
    await barber.save();
  } else if (role === "barber" || updatedUser.role === "barber") {
    barber = await Barber.create({
      userId: updatedUser._id,
      name: updatedUser.name,
      specialties: specialties || null,
      maxQueueSize: maxQueueSize ? Number(maxQueueSize) : 10,
      avgServiceTime: avgServiceTime ? Number(avgServiceTime) : 20,
      isAccepting: isAccepting !== undefined ? Boolean(isAccepting) : true,
      isPaused: isPaused !== undefined ? Boolean(isPaused) : false,
      totalServed: 0,
    });
  }

  res.json({
    ...updatedUser.toObject(),
    id: updatedUser._id,
    barber: barber ? { ...barber.toObject(), id: barber._id } : null,
  });
});

router.delete("/users/:userId", requireAuth as any, async (req: AuthRequest, res: any) => {
  if (req.user?.role !== "admin") {
    return res.status(403).json({ error: "Forbidden: Admin access required" });
  }

  const userId = req.params.userId;
  const currentUserId = (req.user?._id || req.user?.id)?.toString();

  if (currentUserId === userId) {
    return res.status(400).json({ error: "Cannot delete your own admin account" });
  }

  const user = await User.findById(userId);
  if (!user) {
    return res.status(404).json({ error: "User not found" });
  }

  // Remove linked barber profile and cancel any active/pending bookings for this barber
  const barber = await Barber.findOneAndDelete({ userId });
  if (barber) {
    await Booking.updateMany(
      { barberId: barber._id, status: { $in: ["pending", "active", "waitlisted"] } },
      { status: "cancelled", cancelledAt: new Date(), notes: "Barber station was removed by shop admin." }
    );
  }

  // Cancel any active or pending visits booked by this customer
  const customerActiveBookings = await Booking.find({
    customerId: userId,
    status: { $in: ["pending", "active", "waitlisted"] }
  });

  if (customerActiveBookings.length > 0) {
    await Booking.updateMany(
      { customerId: userId, status: { $in: ["pending", "active", "waitlisted"] } },
      { status: "cancelled", cancelledAt: new Date(), notes: "Customer account was removed by shop admin." }
    );
    const affectedBarberIds = Array.from(new Set(customerActiveBookings.map(b => b.barberId.toString())));
    for (const bId of affectedBarberIds) {
      await recalculatePositions(bId);
      emitQueueUpdated(bId, { event: "customerLeft", reason: "accountDeleted" });
    }
  }

  await User.findByIdAndDelete(userId);

  res.json({ message: "User deleted successfully" });
});

export default router;
