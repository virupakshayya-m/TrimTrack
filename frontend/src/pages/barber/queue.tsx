import { useAuth } from "@/hooks/use-auth";
import { useListBarbers, useListQueue } from "@workspace/api-client-react";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Skeleton } from "@/components/ui/skeleton";

export default function BarberQueue() {
  const { user } = useAuth();
  const { data: barbers } = useListBarbers();
  const myBarber = (barbers ?? []).find(b => String(b.userId) === String(user?.id));
  const { data: queues, isLoading } = useListQueue({ query: { refetchInterval: 10000 } as any });

  const myQueue = (queues ?? []).find(q => String(q.barberId) === String(myBarber?.id));

  if (isLoading) return (
    <div className="space-y-3">{[1,2,3].map(i => <Skeleton key={i} className="h-20 rounded-xl" />)}</div>
  );

  return (
    <div className="space-y-6">
      <h1 className="text-2xl font-bold text-foreground">Full Queue View</h1>

      {myQueue ? (
        <>
          <div className="grid grid-cols-3 gap-4">
            <Card><CardContent className="pt-4"><div className="text-2xl font-bold text-foreground">{myQueue.activeQueue.length}</div><div className="text-xs text-muted-foreground mt-0.5">Active</div></CardContent></Card>
            <Card><CardContent className="pt-4"><div className="text-2xl font-bold text-foreground">{myQueue.waitlist.length}</div><div className="text-xs text-muted-foreground mt-0.5">Waitlisted</div></CardContent></Card>
            <Card><CardContent className="pt-4"><div className="text-2xl font-bold text-foreground">{myQueue.upcomingAppointments.length}</div><div className="text-xs text-muted-foreground mt-0.5">Upcoming</div></CardContent></Card>
          </div>

          <div>
            <h2 className="text-lg font-semibold text-foreground mb-3">Active Queue</h2>
            {myQueue.activeQueue.length === 0 ? (
              <div className="text-center py-8 text-muted-foreground/60 border-2 border-dashed rounded-xl">No active customers</div>
            ) : (
              <div className="space-y-2">
                {myQueue.activeQueue.map((b, i) => (
                  <Card key={b.id}>
                    <CardContent className="py-3">
                      <div className="flex items-center gap-3">
                        <span className="text-lg font-bold text-muted-foreground/50 w-6">#{b.position > 0 ? b.position : i+1}</span>
                        <div className="flex-1">
                          <div className="font-medium flex items-center gap-2 text-foreground">
                            <span>{b.guestName || b.customer?.name || "Customer"}</span>
                            {b.bookingType === "appointment" && (
                              <span className="text-[10px] bg-amber-50 text-amber-700 border border-amber-200/80 font-medium px-1.5 py-0.5 rounded">
                                Appointment {b.scheduledAt ? new Date(b.scheduledAt).toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' }) : ""}
                              </span>
                            )}
                          </div>
                          <div className="text-xs text-muted-foreground">{b.service?.name ?? "No service"} • {b.bookingType}</div>
                        </div>
                        <span className={`text-xs px-2.5 py-0.5 rounded-full font-medium ${
                          b.status === "serving" ? "bg-emerald-50 text-emerald-700 border border-emerald-200" :
                          b.bookingType === "appointment" && b.status === "pending" ? "bg-amber-50 text-amber-700 border border-amber-200" :
                          "bg-blue-50 text-blue-700 border border-blue-200"
                        }`}>
                          {b.bookingType === "appointment" && b.status === "pending" ? "Reserved" : b.status}
                        </span>
                      </div>
                    </CardContent>
                  </Card>
                ))}
              </div>
            )}
          </div>

          {myQueue.waitlist.length > 0 && (
            <div>
              <h2 className="text-lg font-semibold text-gray-900 mb-3">Waitlist</h2>
              <div className="space-y-2">
                {myQueue.waitlist.map(b => (
                  <Card key={b.id} className="bg-orange-50 border-orange-200">
                    <CardContent className="py-3">
                      <div className="font-medium">{b.customer?.name}</div>
                      <div className="text-xs text-gray-500">{b.service?.name ?? "No service"}</div>
                    </CardContent>
                  </Card>
                ))}
              </div>
            </div>
          )}
        </>
      ) : (
        <div className="text-center py-12 text-gray-400">No queue data available.</div>
      )}
    </div>
  );
}
