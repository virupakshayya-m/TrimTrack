/**
 * ============================================================
 * PRIORITY QUEUE ENGINE
 * ============================================================
 */

// ---- Weights ----
const A = 3; // Waiting Time weight
const B = 0.5; // Profit weight
const C = 25; // Appointment weight (gives appointment holders chair priority at their reserved slot)
const D = 0.2; // Service Time penalty weight (minimal penalty so premium/multi-service clients aren't demoted)

export const FAIRNESS_THRESHOLD_MINUTES = 25;

export interface QueueCustomer {
  id: string; // Mongoose ObjectId as string
  arrivalTime: Date;
  serviceTime: number;
  profit: number;
  isAppointment: boolean;
  status: string;
  priorityScore: number;
}

export function calculatePriorityScore(customer: Omit<QueueCustomer, "priorityScore" | "id" | "status">, now: Date = new Date()): number {
  const arrivalMs = customer.arrivalTime instanceof Date ? customer.arrivalTime.getTime() : new Date(customer.arrivalTime).getTime();
  const waitingTime = Math.max(0, (now.getTime() - arrivalMs) / 60000);
  const appointment = customer.isAppointment ? 1 : 0;

  return (
    A * waitingTime +
    B * customer.profit +
    C * appointment -
    D * customer.serviceTime
  );
}

export function hasFairnessOverride(customer: { arrivalTime: Date | string }, now: Date = new Date()): boolean {
  const arrivalMs = customer.arrivalTime instanceof Date ? customer.arrivalTime.getTime() : new Date(customer.arrivalTime).getTime();
  const waitingMinutes = (now.getTime() - arrivalMs) / 60000;
  return waitingMinutes >= FAIRNESS_THRESHOLD_MINUTES;
}

export function getWaitingMinutes(arrivalTime: Date | string, now: Date = new Date()): number {
  const arrivalMs = arrivalTime instanceof Date ? arrivalTime.getTime() : new Date(arrivalTime).getTime();
  return Math.max(0, (now.getTime() - arrivalMs) / 60000);
}

export function getNextCustomer(customers: QueueCustomer[]): QueueCustomer | null {
  const active = customers.filter(c => c.status === "active");
  if (active.length === 0) return null;

  const now = new Date();

  // FAIRNESS RULE: Check for starving customers (WT >= 20 min)
  const starving = active.filter(c => hasFairnessOverride(c, now));
  if (starving.length > 0) {
    // Among starving, serve the one who has waited the longest (FIFO)
    return starving.reduce((oldest, curr) => {
      const oldestMs = oldest.arrivalTime instanceof Date ? oldest.arrivalTime.getTime() : new Date(oldest.arrivalTime).getTime();
      const currMs = curr.arrivalTime instanceof Date ? curr.arrivalTime.getTime() : new Date(curr.arrivalTime).getTime();
      return currMs < oldestMs ? curr : oldest;
    });
  }

  // Normal: highest priority score wins
  return active.reduce((best, curr) => {
    const bestScore = calculatePriorityScore(best, now);
    const currScore = calculatePriorityScore(curr, now);
    return currScore > bestScore ? curr : best;
  });
}

export function rebalanceQueue(customers: QueueCustomer[]): QueueCustomer[] {
  const now = new Date();

  return [...customers].sort((a, b) => {
    const aStarving = hasFairnessOverride(a, now);
    const bStarving = hasFairnessOverride(b, now);

    if (aStarving && !bStarving) return -1;
    if (!aStarving && bStarving) return 1;

    const msA = a.arrivalTime instanceof Date ? a.arrivalTime.getTime() : new Date(a.arrivalTime).getTime();
    const msB = b.arrivalTime instanceof Date ? b.arrivalTime.getTime() : new Date(b.arrivalTime).getTime();

    if (aStarving && bStarving) {
      return msA - msB;
    }

    const scoreA = calculatePriorityScore(a, now);
    const scoreB = calculatePriorityScore(b, now);
    return scoreB - scoreA;
  });
}
