import { useEffect, useState, useRef } from "react";
import { Link } from "wouter";
import { useAuth } from "@/hooks/use-auth";
import { useQueueSocket } from "@/hooks/use-queue-socket";
import {
  useGetMyQueuePosition,
  useListBarbers,
  useListServices,
  useListQueue,
  useJoinQueue,
  useCancelBooking,
} from "@workspace/api-client-react";
import { useQueryClient } from "@tanstack/react-query";
import {
  getGetMyQueuePositionQueryKey,
  getListBarbersQueryKey,
  getListQueueQueryKey,
} from "@workspace/api-client-react";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Skeleton } from "@/components/ui/skeleton";
import { useToast } from "@/hooks/use-toast";
import {
  Dialog,
  DialogContent,
  DialogHeader,
  DialogTitle,
  DialogDescription,
} from "@/components/ui/dialog";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";
import { Label } from "@/components/ui/label";
import { Users, Clock, AlertCircle, Sparkles } from "lucide-react";
import { Alert, AlertDescription, AlertTitle } from "@/components/ui/alert";

function WaitTimer({ estimatedMinutes, isPositionOne }: { estimatedMinutes: number; isPositionOne?: boolean }) {
  const [remaining, setRemaining] = useState(estimatedMinutes * 60);
  const [prevMinutes, setPrevMinutes] = useState(estimatedMinutes);

  if (estimatedMinutes !== prevMinutes) {
    setPrevMinutes(estimatedMinutes);
    setRemaining(estimatedMinutes * 60);
  }

  useEffect(() => {
    if (remaining <= 0) return;
    const timer = setInterval(() => setRemaining(r => Math.max(0, r - 1)), 1000);
    return () => clearInterval(timer);
  }, [remaining]);

  if (isPositionOne && remaining <= 120) {
    return (
      <div className="flex flex-col items-center">
        <span className="inline-flex items-center gap-1.5 px-2.5 py-1 rounded-full text-xs font-semibold bg-amber-100 text-amber-800 border border-amber-300 animate-pulse">
          <Sparkles className="w-3.5 h-3.5 text-amber-600" /> Finishing Touches
        </span>
        <span className="text-[11px] text-amber-700 mt-1 font-medium">Almost ready • You&apos;re next</span>
      </div>
    );
  }

  const mins = Math.floor(remaining / 60);
  const secs = remaining % 60;
  return (
    <span className="font-mono text-3xl font-bold text-accent">
      {mins}:{secs.toString().padStart(2, "0")}
    </span>
  );
}

export default function CustomerDashboard() {
  const { user } = useAuth();
  const queryClient = useQueryClient();
  const { toast } = useToast();

  // Subscribe to real-time queue events via Socket.IO
  useQueueSocket();

  const [joinModalOpen, setJoinModalOpen] = useState(false);
  const [selectedBarber, setSelectedBarber] = useState<string>("auto");
  const [selectedService, setSelectedService] = useState<string>("");

  const { data: position, isLoading: posLoading, isError: posError } = useGetMyQueuePosition({
    query: {
      refetchInterval: 15000,
      retry: (failureCount: number, error: any) => {
        if (error?.status === 404) return false;
        return failureCount < 2;
      },
    } as any
  });

  const prevStatus = useRef<string | undefined>(undefined);

  useEffect(() => {
    if (!position) {
      if (prevStatus.current === "serving") {
        toast({ title: "Service Complete", description: "Thank you for visiting!" });
      } else if (prevStatus.current === "pending" || prevStatus.current === "waitlisted") {
        // We can't know for sure if it was cancelled by admin or served, but if it disappears from pending...
        // Let's assume cancelled if it didn't reach serving, unless we don't want to over-toast.
        // The mutation will handle self-cancellations.
      }
      prevStatus.current = undefined;
      return;
    }

    if (position.status !== prevStatus.current) {
      if (prevStatus.current === "pending" && position.status === "serving") {
        toast({ 
          title: "It's your turn!", 
          description: "Your service has started. Please proceed to the barber chair.",
          duration: 10000,
        });
      } else if (position.status === "cancelled" && prevStatus.current !== undefined) {
        toast({ 
          title: "Booking Cancelled", 
          description: "Your booking was cancelled.",
          variant: "destructive"
        });
      }
      prevStatus.current = position.status;
    }
  }, [position, toast]);

  const inQueue = !posError && !!position;

  const { data: barbers, isLoading: barbersLoading } = useListBarbers(undefined, {
    query: { refetchInterval: 15000 } as any
  });

  const { data: services } = useListServices();

  const { data: queues } = useListQueue({ query: { refetchInterval: 15000 } as any });

  const activeServices = (services ?? []).filter(s => s.isActive);

  const joinQueue = useJoinQueue({
    mutation: {
      onSuccess: () => {
        queryClient.invalidateQueries({ queryKey: getGetMyQueuePositionQueryKey() });
        queryClient.invalidateQueries({ queryKey: getListBarbersQueryKey() });
        queryClient.invalidateQueries({ queryKey: getListQueueQueryKey() });
        setJoinModalOpen(false);
        toast({ title: "Joined queue", description: "You have been added to the queue." });
      },
      onError: (err: any) => {
        toast({
          title: "Could not join queue",
          description: err?.data?.message ?? err?.data?.error ?? "Please try again.",
          variant: "destructive"
        });
      }
    }
  });

  const cancelBooking = useCancelBooking({
    mutation: {
      onSuccess: (data) => {
        queryClient.invalidateQueries({ queryKey: getGetMyQueuePositionQueryKey() });
        queryClient.invalidateQueries({ queryKey: getListBarbersQueryKey() });
        queryClient.invalidateQueries({ queryKey: getListQueueQueryKey() });
        toast({
          title: data.penaltyApplied ? "Cancelled with penalty" : "Booking cancelled",
          description: data.message,
          variant: data.penaltyApplied ? "destructive" : "default",
        });
      }
    }
  });

  const handleJoinConfirm = () => {
    if (!selectedService) {
      toast({ title: "Service required", description: "Please select a service to continue.", variant: "destructive" });
      return;
    }
    const serviceId = selectedService as any;
    if (selectedBarber === "auto") {
      joinQueue.mutate({ data: { autoAssign: true, serviceId } });
    } else {
      joinQueue.mutate({ data: { barberId: selectedBarber as any, serviceId } });
    }
  };

  const handleCancel = () => {
    if (position) {
      cancelBooking.mutate({ bookingId: position.id });
    }
  };

  const statusColor: Record<string, string> = {
    active: "bg-blue-50 text-blue-700 border border-blue-200",
    serving: "bg-emerald-50 text-emerald-700 border border-emerald-200",
    pending: "bg-amber-50 text-amber-700 border border-amber-200",
    waitlisted: "bg-purple-50 text-purple-700 border border-purple-200",
    completed: "bg-muted text-muted-foreground border border-border",
    cancelled: "bg-red-50 text-red-700 border border-red-200",
    "no-show": "bg-rose-50 text-rose-700 border border-rose-200",
  };

  const availableBarbers = (barbers ?? []).filter(b => b.isAccepting && !b.isPaused);

  return (
    <div className="space-y-6">
      <div>
        <h1 className="text-2xl font-bold text-foreground">Welcome, {user?.name}</h1>
        <p className="text-muted-foreground text-sm mt-1">Manage your queue position and bookings</p>
      </div>

      {user?.penaltyPoints && user.penaltyPoints > 0 ? (
        <div className="rounded-lg border border-red-200 bg-red-50/80 p-4 text-sm text-red-700">
          You have {user.penaltyPoints} penalty point{user.penaltyPoints > 1 ? "s" : ""} due to late cancellations.
          Cancel before 20 minutes to avoid penalties.
        </div>
      ) : null}

      {posLoading ? (
        <Skeleton className="h-48 w-full rounded-xl" />
      ) : inQueue && position ? (
        <>
          {position.wasTransferred && (
            <Alert className="mb-4 border-blue-200 bg-blue-50">
              <AlertCircle className="h-4 w-4 text-blue-600" />
              <AlertTitle className="text-blue-800">Notice: Barber Transfer</AlertTitle>
              <AlertDescription className="text-blue-700">
                {position.transferNote || "You have been transferred to a new barber due to an emergency. Your position has been preserved."}
              </AlertDescription>
            </Alert>
          )}
          <Card className="border border-border/80 bg-card shadow-sm hover:shadow-md transition-shadow">
          <CardHeader className="pb-2">
            <div className="flex items-center justify-between">
              <CardTitle className="text-lg text-foreground">Your Queue Status</CardTitle>
              <span className={`text-xs px-2.5 py-0.5 rounded-full font-medium ${statusColor[position.status] ?? "bg-muted text-muted-foreground"}`}>
                {position.status.charAt(0).toUpperCase() + position.status.slice(1)}
              </span>
            </div>
          </CardHeader>
          <CardContent>
            {position.status === "serving" ? (
              <div className="text-center py-4">
                <div className="text-3xl font-extrabold text-emerald-600 mb-1">It&apos;s your turn!</div>
                <p className="text-muted-foreground text-sm">Please proceed to the barber chair.</p>
              </div>
            ) : (
              <div className="flex items-center justify-between">
                <div>
                  <div className="text-xs uppercase tracking-wider text-muted-foreground font-medium mb-1">Position in queue</div>
                  <div className="text-4xl font-extrabold text-foreground">#{position.position}</div>
                  {position.bookingType === "appointment" && (
                    <div className="text-xs text-amber-700 font-medium mt-1 bg-amber-50 border border-amber-200/80 px-2 py-0.5 rounded-full inline-block">
                      Reserved Appointment {position.scheduledAt ? `• ${new Date(position.scheduledAt).toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' })}` : ""}
                    </div>
                  )}
                </div>
                <div className="text-center">
                  <div className="text-xs uppercase tracking-wider text-muted-foreground font-medium mb-1">Estimated wait</div>
                  <WaitTimer 
                    estimatedMinutes={position.estimatedWaitMinutes} 
                    isPositionOne={position.position === 1}
                  />
                </div>
              </div>
            )}
            {position.position === 1 && position.status === "active" && (
              <div className="mt-3 text-xs bg-amber-50 border border-amber-200 text-amber-800 px-3 py-2 rounded-lg flex items-center gap-2">
                <Sparkles className="w-4 h-4 text-amber-600 shrink-0 animate-pulse" />
                <span>The barber is currently finishing up the previous customer. You are next up!</span>
              </div>
            )}
            <div className="mt-4 flex gap-3">
              <Button
                variant="outline"
                size="sm"
                onClick={handleCancel}
                disabled={cancelBooking.isPending}
                className="border-red-200 text-red-600 hover:bg-red-50"
              >
                {cancelBooking.isPending ? "Cancelling..." : "Leave Queue"}
              </Button>
            </div>
          </CardContent>
        </Card>
      </>
      ) : (
        <Card>
          <CardContent className="py-8 text-center">
            <p className="text-muted-foreground mb-4 text-sm">You are not currently in any queue.</p>
            <div className="flex flex-col sm:flex-row gap-3 justify-center">
              <Button
                onClick={() => {
                  setSelectedBarber("auto");
                  setSelectedService("");
                  setJoinModalOpen(true);
                }}
                className="bg-primary text-primary-foreground hover:bg-primary/90"
              >
                Join Queue
              </Button>
              <Link href="/customer/book">
                <Button variant="outline">Book Appointment</Button>
              </Link>
            </div>
          </CardContent>
        </Card>
      )}

      <div>
        <h2 className="text-lg font-semibold text-foreground mb-3">Live Queue — All Barbers</h2>
        {barbersLoading ? (
          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-4">
            {[1, 2, 3].map(i => <Skeleton key={i} className="h-48 rounded-xl" />)}
          </div>
        ) : (
          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-4">
            {(barbers ?? []).map((barber) => {
              const barberQueue = (queues ?? []).find(q => String(q.barberId) === String(barber.id));
              const queueEntries = barberQueue?.activeQueue ?? [];

              return (
                <Card key={barber.id} className={!barber.isAccepting ? "opacity-60" : ""}>
                  <CardContent className="pt-5">
                    <div className="flex items-center justify-between mb-3">
                      <div>
                        <div className="font-semibold text-foreground">{barber.name}</div>
                        {barber.specialties && (
                          <div className="text-xs text-muted-foreground mt-0.5">{barber.specialties}</div>
                        )}
                      </div>
                      <span className={`text-xs px-2.5 py-0.5 rounded-full font-medium ${
                        !barber.isAccepting ? "bg-red-50 text-red-700 border border-red-200" :
                        barber.isPaused ? "bg-amber-50 text-amber-700 border border-amber-200" :
                        "bg-emerald-50 text-emerald-700 border border-emerald-200"
                      }`}>
                        {!barber.isAccepting ? "Closed" : barber.isPaused ? "Paused" : "Open"}
                      </span>
                    </div>

                    <div className="flex justify-between text-sm text-muted-foreground mb-2">
                      <span className="flex items-center gap-1"><Users className="w-3.5 h-3.5" /> {barber.activeQueueCount} in queue</span>
                      <span className="flex items-center gap-1"><Clock className="w-3.5 h-3.5" /> ~{barber.estimatedWaitTime} min</span>
                    </div>
                    <div className="w-full bg-muted rounded-full h-1.5 mb-3">
                      <div
                        className="bg-accent h-1.5 rounded-full transition-all"
                        style={{ width: `${Math.min(100, ((barber.activeQueueCount ?? 0) / barber.maxQueueSize) * 100)}%` }}
                      />
                    </div>

                    {queueEntries.length > 0 ? (
                      <div className="space-y-1 mb-3">
                        {queueEntries.slice(0, 4).map((entry) => (
                          <div key={entry.id} className="flex items-center gap-2 text-xs">
                            <span className="text-muted-foreground/60 font-mono w-4">#{entry.position > 0 ? entry.position : 0}</span>
                            <span className={`w-1.5 h-1.5 rounded-full shrink-0 ${
                              entry.status === "serving" ? "bg-emerald-500" :
                              entry.bookingType === "appointment" ? "bg-amber-500" :
                              "bg-blue-400"
                            }`} />
                            <span className="text-foreground font-medium truncate flex items-center gap-1">
                              <span>
                                {entry.bookingType === "appointment" && entry.status === "pending"
                                  ? "Reserved Appt"
                                  : (entry.guestName || entry.customer?.name || "Customer")}
                              </span>
                              {entry.bookingType === "appointment" && (
                                <span className="text-[10px] text-amber-700 bg-amber-50 border border-amber-200/80 font-medium px-1 rounded">Appt</span>
                              )}
                            </span>
                            <span className="text-muted-foreground ml-auto shrink-0">{entry.service?.name ?? "—"}</span>
                          </div>
                        ))}
                        {queueEntries.length > 4 && (
                          <div className="text-xs text-muted-foreground text-center">+{queueEntries.length - 4} more</div>
                        )}
                      </div>
                    ) : barber.isAccepting ? (
                      <div className="text-xs text-muted-foreground text-center py-2 mb-2">Queue is empty</div>
                    ) : null}

                    {barber.isAccepting && !barber.isPaused && (
                      <Button
                        size="sm"
                        className="w-full bg-primary text-primary-foreground hover:bg-primary/90"
                        onClick={() => {
                          setSelectedBarber(String(barber.id));
                          setSelectedService("");
                          setJoinModalOpen(true);
                        }}
                        disabled={joinQueue.isPending || inQueue}
                      >
                        {inQueue ? "Already in Queue" : "Join Queue"}
                      </Button>
                    )}
                  </CardContent>
                </Card>
              );
            })}
          </div>
        )}
      </div>

      <Dialog open={joinModalOpen} onOpenChange={setJoinModalOpen}>
        <DialogContent>
          <DialogHeader>
            <DialogTitle>Join Queue</DialogTitle>
            <DialogDescription>
              Choose your barber and select a service to get started.
            </DialogDescription>
          </DialogHeader>
          <div className="space-y-4 pt-2">
            <div>
              <Label className="mb-1.5 block">Select Barber</Label>
              <Select value={selectedBarber} onValueChange={setSelectedBarber}>
                <SelectTrigger>
                  <SelectValue placeholder="Choose a barber" />
                </SelectTrigger>
                <SelectContent>
                  <SelectItem value="auto">
                    Any Barber (Shortest Wait)
                  </SelectItem>
                  {availableBarbers.map(b => (
                    <SelectItem key={b.id} value={String(b.id)}>
                      {b.name} — ~{b.estimatedWaitTime} min ({b.activeQueueCount}/{b.maxQueueSize})
                    </SelectItem>
                  ))}
                </SelectContent>
              </Select>
            </div>

            <div>
              <Label className="mb-1.5 block">
                Service <span className="text-red-500">*</span>
              </Label>
              <Select value={selectedService} onValueChange={setSelectedService}>
                <SelectTrigger>
                  <SelectValue placeholder="Select a service" />
                </SelectTrigger>
                <SelectContent>
                  {activeServices.map(s => (
                    <SelectItem key={s.id} value={String(s.id)}>
                      {s.name} — {s.durationMinutes}min — ₹{s.price}
                    </SelectItem>
                  ))}
                </SelectContent>
              </Select>
              {!selectedService && (
                <p className="text-xs text-red-500 mt-1">A service is required to join the queue.</p>
              )}
            </div>

            {availableBarbers.length === 0 && (
              <p className="text-sm text-red-600">No barbers are currently accepting customers.</p>
            )}

            <div className="flex gap-3 pt-2">
              <Button
                className="flex-1 bg-gray-900 text-white hover:bg-gray-800"
                onClick={handleJoinConfirm}
                disabled={joinQueue.isPending || availableBarbers.length === 0 || !selectedService}
              >
                {joinQueue.isPending ? "Joining..." : "Confirm"}
              </Button>
              <Button variant="outline" className="flex-1" onClick={() => setJoinModalOpen(false)}>
                Cancel
              </Button>
            </div>
          </div>
        </DialogContent>
      </Dialog>
    </div>
  );
}
