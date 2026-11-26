import { useState, useEffect } from "react";
import { Link } from "wouter";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
import { Card, CardContent } from "@/components/ui/card";
import {
  Scissors,
  Clock,
  Users,
  ArrowRight,
  LayoutDashboard,
  Calendar,
  Sparkles,
  CheckCircle2,
  Star,
  ShieldCheck,
  Zap,
  Timer,
  Check,
} from "lucide-react";
import { useAuth } from "@/hooks/use-auth";
import { useListServices } from "@workspace/api-client-react";
import { SiteFooter } from "@/components/layout/SiteFooter";

export default function Home() {
  const { user, isAuthenticated } = useAuth();
  const { data: remoteServices } = useListServices();

  // Simulated live queue countdown for the visual preview card
  const [demoTimer, setDemoTimer] = useState(765); // 12m 45s
  useEffect(() => {
    const interval = setInterval(() => {
      setDemoTimer((prev) => (prev > 60 ? prev - 1 : 765));
    }, 1000);
    return () => clearInterval(interval);
  }, []);

  const formatTimer = (totalSecs: number) => {
    const mins = Math.floor(totalSecs / 60);
    const secs = totalSecs % 60;
    return `${mins}:${secs.toString().padStart(2, "0")}`;
  };

  const getDashboardPath = () => {
    if (!user) return "/customer";
    if (user.role === "admin") return "/admin";
    if (user.role === "barber") return "/barber";
    return "/customer";
  };

  // Fallback curated services if backend has not populated yet
  const defaultServices = [
    {
      id: "s1",
      name: "Signature Precision Haircut",
      description: "Consultation, custom tailored fade or scissor cut, wash & styling with premium pomade.",
      durationMinutes: 30,
      price: 350,
      popular: true,
    },
    {
      id: "s2",
      name: "Beard Sculpt & Hot Towel",
      description: "Straight razor lineup, hot essential oil towel treatment, and beard conditioning balm.",
      durationMinutes: 20,
      price: 250,
      popular: false,
    },
    {
      id: "s3",
      name: "The Executive Full Treatment",
      description: "Haircut, beard trim, exfoliating face scrub, dual hot towels, and revitalizing scalp massage.",
      durationMinutes: 50,
      price: 600,
      popular: true,
    },
    {
      id: "s4",
      name: "Clean Skin Fade & Razor Lineup",
      description: "Zero skin taper or drop fade with crisp straight-edge perimeter finish.",
      durationMinutes: 35,
      price: 400,
      popular: false,
    },
  ];

  const displayServices =
    remoteServices && remoteServices.length > 0
      ? remoteServices.filter((s) => s.isActive).slice(0, 4)
      : defaultServices;

  return (
    <div className="min-h-screen bg-background flex flex-col selection:bg-accent/20 selection:text-accent-foreground">
      {/* Navigation Header */}
      <header className="px-6 py-4 flex items-center justify-between border-b bg-card/80 backdrop-blur-md sticky top-0 z-40 transition-all">
        <Link href="/">
          <div className="flex items-center gap-2.5 font-bold text-xl cursor-pointer group">
            <div className="h-9 w-9 rounded-lg bg-accent/15 flex items-center justify-center text-accent group-hover:scale-105 transition-transform">
              <Scissors className="h-5 w-5" />
            </div>
            <div className="flex flex-col">
              <span className="leading-tight tracking-tight text-foreground font-extrabold flex items-center gap-1.5">
                TrimTrack
                <span className="relative flex h-2 w-2">
                  <span className="animate-ping absolute inline-flex h-full w-full rounded-full bg-emerald-400 opacity-75"></span>
                  <span className="relative inline-flex rounded-full h-2 w-2 bg-emerald-500"></span>
                </span>
              </span>
              <span className="text-[10px] text-muted-foreground uppercase tracking-widest font-semibold">
                Salon & Queue
              </span>
            </div>
          </div>
        </Link>

        {/* User Navigation Actions */}
        <div className="flex items-center gap-3">
          {isAuthenticated && user ? (
            <div className="flex items-center gap-3">
              <div className="hidden sm:flex flex-col text-right">
                <span className="text-xs font-semibold text-foreground">{user.name}</span>
                <span className="text-[10px] text-muted-foreground capitalize font-medium">
                  {user.role} Account
                </span>
              </div>
              <Link href={getDashboardPath()}>
                <Button className="flex items-center gap-2 bg-primary hover:bg-primary/90 text-primary-foreground shadow-sm">
                  <LayoutDashboard className="h-4 w-4" />
                  <span>Go to Dashboard</span>
                </Button>
              </Link>
            </div>
          ) : (
            <div className="flex items-center gap-2.5">
              <Link href="/login">
                <Button variant="ghost" size="sm" className="font-medium text-foreground hover:bg-muted">
                  Sign In
                </Button>
              </Link>
              <Link href="/register">
                <Button size="sm" className="bg-primary hover:bg-primary/90 text-primary-foreground font-semibold shadow-xs">
                  Join the Line
                </Button>
              </Link>
            </div>
          )}
        </div>
      </header>

      {/* Hero Section */}
      <section className="relative overflow-hidden pt-12 pb-20 md:py-24 border-b bg-gradient-to-b from-background via-card/30 to-background">
        {/* Subtle Ambient Glow */}
        <div
          className="absolute top-1/4 left-1/2 -translate-x-1/2 -translate-y-1/2 w-[600px] h-[350px] bg-accent/10 rounded-full blur-3xl pointer-events-none -z-10"
          aria-hidden="true"
        />

        <div className="max-w-6xl mx-auto px-6">
          <div className="grid grid-cols-1 lg:grid-cols-12 gap-12 lg:gap-8 items-center">
            {/* Left Column: Value Proposition & Call to Actions */}
            <div className="lg:col-span-7 space-y-6 text-center lg:text-left">
              {/* Product Badge */}
              <div className="inline-flex items-center gap-2 rounded-full border border-accent/30 bg-accent/10 px-3.5 py-1 text-xs font-semibold text-accent-foreground">
                <Sparkles className="h-3.5 w-3.5 text-accent animate-pulse" />
                <span>Next-Gen Barbershop Experience</span>
              </div>

              {/* Main Headline */}
              <h1 className="text-4xl sm:text-5xl md:text-6xl font-extrabold tracking-tight text-foreground leading-[1.12]">
                Take the chaos out of <br />
                <span className="text-accent underline decoration-accent/30 decoration-wavy decoration-2">
                  walk-in visits.
                </span>
              </h1>

              {/* Description */}
              <p className="text-base sm:text-lg text-muted-foreground max-w-xl mx-auto lg:mx-0 leading-relaxed">
                A smart, real-time queue platform that lets customers track their spot from anywhere,
                barbers control their chair turnaround, and shop owners eliminate waiting room congestion.
              </p>

              {/* Action Buttons */}
              <div className="flex flex-col sm:flex-row gap-3.5 pt-2 justify-center lg:justify-start">
                {isAuthenticated && user ? (
                  <>
                    <Link href={getDashboardPath()}>
                      <Button size="lg" className="h-13 px-7 text-base font-semibold shadow-md bg-primary hover:bg-primary/90 text-primary-foreground">
                        Open My Dashboard <ArrowRight className="ml-2 h-4 w-4" />
                      </Button>
                    </Link>
                    {user.role === "customer" && (
                      <Link href="/customer/book">
                        <Button variant="outline" size="lg" className="h-13 px-7 text-base font-semibold border-muted-foreground/30 hover:bg-muted">
                          <Calendar className="mr-2 h-4 w-4 text-accent" /> Book Appointment
                        </Button>
                      </Link>
                    )}
                    {user.role === "barber" && (
                      <Link href="/barber/queue">
                        <Button variant="outline" size="lg" className="h-13 px-7 text-base font-semibold border-muted-foreground/30 hover:bg-muted">
                          <Users className="mr-2 h-4 w-4 text-accent" /> Manage Live Queue
                        </Button>
                      </Link>
                    )}
                    {user.role === "admin" && (
                      <Link href="/admin/queue">
                        <Button variant="outline" size="lg" className="h-13 px-7 text-base font-semibold border-muted-foreground/30 hover:bg-muted">
                          <Clock className="mr-2 h-4 w-4 text-accent" /> Live Monitor
                        </Button>
                      </Link>
                    )}
                  </>
                ) : (
                  <>
                    <Link href="/register">
                      <Button size="lg" className="h-13 px-7 text-base font-semibold shadow-md bg-primary hover:bg-primary/90 text-primary-foreground">
                        Join the Queue <ArrowRight className="ml-2 h-4 w-4" />
                      </Button>
                    </Link>
                    <Link href="/login">
                      <Button variant="outline" size="lg" className="h-13 px-7 text-base font-semibold border-muted-foreground/30 hover:bg-muted">
                        <Users className="mr-2 h-4 w-4 text-accent" /> Barber Portal
                      </Button>
                    </Link>
                  </>
                )}
              </div>

              {/* Trust Badges */}
              <div className="pt-4 flex flex-wrap items-center justify-center lg:justify-start gap-6 text-xs text-muted-foreground">
                <div className="flex items-center gap-1.5">
                  <Star className="h-4 w-4 text-amber-500 fill-amber-500" />
                  <span className="font-medium text-foreground">4.9 / 5</span>
                  <span>(2,500+ happy clients)</span>
                </div>
                <div className="flex items-center gap-1.5">
                  <Timer className="h-4 w-4 text-emerald-500" />
                  <span>Avg. Wait: <strong>~14 min</strong></span>
                </div>
                <div className="flex items-center gap-1.5">
                  <ShieldCheck className="h-4 w-4 text-accent" />
                  <span>Zero Waiting Room Clutter</span>
                </div>
              </div>
            </div>

            {/* Right Column: Live Interactive Queue Mockup */}
            <div className="lg:col-span-5 flex justify-center">
              <div className="w-full max-w-md bg-card rounded-2xl border border-border/80 shadow-xl overflow-hidden transition-all hover:shadow-2xl">
                {/* Header Strip */}
                <div className="bg-muted/70 px-4 py-3 border-b flex items-center justify-between">
                  <div className="flex items-center gap-2">
                    <span className="relative flex h-2.5 w-2.5">
                      <span className="animate-ping absolute inline-flex h-full w-full rounded-full bg-emerald-400 opacity-75"></span>
                      <span className="relative inline-flex rounded-full h-2.5 w-2.5 bg-emerald-500"></span>
                    </span>
                    <span className="text-xs font-bold text-foreground">Live Queue Radar</span>
                  </div>
                  <Badge variant="outline" className="text-[11px] bg-background font-mono font-medium">
                    Chair #01 Active
                  </Badge>
                </div>

                {/* Queue Card Body */}
                <div className="p-5 space-y-4">
                  {/* Barber Info Card */}
                  <div className="flex items-center justify-between bg-muted/40 p-3 rounded-xl border border-border/60">
                    <div className="flex items-center gap-3">
                      <div className="h-10 w-10 rounded-full bg-accent/20 flex items-center justify-center font-bold text-accent text-sm">
                        MV
                      </div>
                      <div>
                        <p className="text-sm font-semibold text-foreground">Marcus Vance</p>
                        <p className="text-xs text-muted-foreground">Master Stylist • Line: 2 waiting</p>
                      </div>
                    </div>
                    <Badge className="bg-emerald-500/10 text-emerald-600 dark:text-emerald-400 border-emerald-500/20 text-xs">
                      Accepting
                    </Badge>
                  </div>

                  {/* Customer Status Widget */}
                  <div className="rounded-xl border border-accent/30 bg-accent/5 p-4 space-y-3">
                    <div className="flex items-center justify-between text-xs font-semibold">
                      <span className="text-accent-foreground flex items-center gap-1.5">
                        <Zap className="h-3.5 w-3.5 text-accent" /> Next Up in Queue
                      </span>
                      <span className="text-accent-foreground">Position #2</span>
                    </div>

                    <div className="flex items-baseline justify-between">
                      <div>
                        <p className="text-2xl font-mono font-bold text-foreground tracking-tight">
                          ~{formatTimer(demoTimer)}
                        </p>
                        <p className="text-[11px] text-muted-foreground">Estimated wait time</p>
                      </div>
                      <Badge className="bg-amber-500/15 text-amber-600 dark:text-amber-400 border-amber-500/30 text-xs">
                        Prepare to head in
                      </Badge>
                    </div>

                    {/* Progress Visual */}
                    <div className="space-y-1.5 pt-1">
                      <div className="w-full bg-muted rounded-full h-2 overflow-hidden">
                        <div
                          className="bg-accent h-2 rounded-full transition-all duration-1000"
                          style={{ width: "65%" }}
                        />
                      </div>
                      <div className="flex justify-between text-[10px] text-muted-foreground">
                        <span>1. In Chair (Serving)</span>
                        <span className="font-semibold text-accent">2. You</span>
                        <span>3. Next</span>
                      </div>
                    </div>
                  </div>

                  {/* Bottom Notification Callout */}
                  <div className="flex items-center gap-2.5 text-xs text-muted-foreground bg-muted/30 px-3 py-2 rounded-lg">
                    <CheckCircle2 className="h-4 w-4 text-emerald-500 shrink-0" />
                    <span>Real-time alerts via WebSockets & SMS when ready.</span>
                  </div>
                </div>
              </div>
            </div>
          </div>
        </div>
      </section>

      {/* Metrics Bar */}
      <section className="border-b bg-card py-8 px-6">
        <div className="max-w-6xl mx-auto grid grid-cols-2 md:grid-cols-4 gap-6 text-center">
          <div className="space-y-1">
            <p className="text-3xl md:text-4xl font-extrabold text-foreground tracking-tight">~14m</p>
            <p className="text-xs text-muted-foreground font-medium uppercase tracking-wider">Average Wait Time</p>
          </div>
          <div className="space-y-1">
            <p className="text-3xl md:text-4xl font-extrabold text-accent tracking-tight">100%</p>
            <p className="text-xs text-muted-foreground font-medium uppercase tracking-wider">Live Socket Updates</p>
          </div>
          <div className="space-y-1">
            <p className="text-3xl md:text-4xl font-extrabold text-foreground tracking-tight">0</p>
            <p className="text-xs text-muted-foreground font-medium uppercase tracking-wider">Wasted Waiting Room Hours</p>
          </div>
          <div className="space-y-1">
            <p className="text-3xl md:text-4xl font-extrabold text-accent tracking-tight">5,000+</p>
            <p className="text-xs text-muted-foreground font-medium uppercase tracking-wider">Cuts Completed</p>
          </div>
        </div>
      </section>

      {/* How It Works Section */}
      <section className="py-16 md:py-24 px-6 border-b bg-background">
        <div className="max-w-6xl mx-auto space-y-12">
          <div className="text-center max-w-2xl mx-auto space-y-3">
            <Badge variant="outline" className="border-accent/40 text-accent font-semibold text-xs">
              Simple 3-Step Process
            </Badge>
            <h2 className="text-3xl md:text-4xl font-bold tracking-tight text-foreground">
              How TrimTrack Works
            </h2>
            <p className="text-muted-foreground text-sm sm:text-base">
              Say goodbye to guessing how long the line is. Track every step right from your smartphone.
            </p>
          </div>

          <div className="grid grid-cols-1 md:grid-cols-3 gap-8">
            {/* Step 1 */}
            <div className="relative bg-card p-7 rounded-2xl border shadow-xs hover:border-accent/40 transition-all group">
              <div className="h-12 w-12 rounded-xl bg-accent/10 text-accent font-extrabold text-lg flex items-center justify-center mb-5 group-hover:scale-110 transition-transform">
                1
              </div>
              <h3 className="text-xl font-bold text-foreground mb-2">Check Live Waits</h3>
              <p className="text-sm text-muted-foreground leading-relaxed">
                Open TrimTrack to see available stylists, active queue sizes, and estimated wait times before stepping out.
              </p>
            </div>

            {/* Step 2 */}
            <div className="relative bg-card p-7 rounded-2xl border shadow-xs hover:border-accent/40 transition-all group">
              <div className="h-12 w-12 rounded-xl bg-accent/10 text-accent font-extrabold text-lg flex items-center justify-center mb-5 group-hover:scale-110 transition-transform">
                2
              </div>
              <h3 className="text-xl font-bold text-foreground mb-2">Join Queue or Book</h3>
              <p className="text-sm text-muted-foreground leading-relaxed">
                Enter the virtual line instantly with auto-assignment, or schedule a reserved appointment slot that fits your day.
              </p>
            </div>

            {/* Step 3 */}
            <div className="relative bg-card p-7 rounded-2xl border shadow-xs hover:border-accent/40 transition-all group">
              <div className="h-12 w-12 rounded-xl bg-accent/10 text-accent font-extrabold text-lg flex items-center justify-center mb-5 group-hover:scale-110 transition-transform">
                3
              </div>
              <h3 className="text-xl font-bold text-foreground mb-2">Arrive When Called</h3>
              <p className="text-sm text-muted-foreground leading-relaxed">
                Watch your live countdown timer update. Walk directly into the shop and hop into the chair without delays.
              </p>
            </div>
          </div>
        </div>
      </section>

      {/* Services Showcase */}
      <section className="py-16 md:py-24 px-6 border-b bg-card/40">
        <div className="max-w-6xl mx-auto space-y-12">
          <div className="flex flex-col md:flex-row md:items-end justify-between gap-4">
            <div className="space-y-2">
              <Badge variant="outline" className="border-accent/40 text-accent font-semibold text-xs">
                Services & Menu
              </Badge>
              <h2 className="text-3xl md:text-4xl font-bold tracking-tight text-foreground">
                Popular Barbershop Services
              </h2>
              <p className="text-muted-foreground text-sm max-w-xl">
                Every service comes with a consultation, precision styling, and our on-time guarantee.
              </p>
            </div>
            <div>
              <Link href={isAuthenticated ? "/customer/book" : "/register"}>
                <Button variant="outline" className="font-semibold text-xs h-9">
                  View Full Menu & Book <ArrowRight className="ml-1.5 h-3.5 w-3.5" />
                </Button>
              </Link>
            </div>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-6">
            {displayServices.map((service: any) => (
              <Card key={service.id} className="flex flex-col justify-between hover:shadow-md transition-all border-border/80">
                <CardContent className="p-6 space-y-4 flex-1 flex flex-col justify-between">
                  <div className="space-y-2">
                    <div className="flex items-start justify-between gap-2">
                      <h4 className="font-bold text-base text-foreground leading-snug">{service.name}</h4>
                      <span className="font-extrabold text-accent text-lg shrink-0">₹{service.price}</span>
                    </div>
                    <p className="text-xs text-muted-foreground leading-relaxed line-clamp-3">
                      {service.description || "Premium styling and personalized grooming tailored to your style."}
                    </p>
                  </div>

                  <div className="pt-2 border-t flex items-center justify-between text-xs text-muted-foreground">
                    <span className="flex items-center gap-1 font-medium">
                      <Clock className="h-3.5 w-3.5 text-accent" /> {service.durationMinutes} mins
                    </span>
                    <Link href={isAuthenticated ? "/customer/book" : "/register"}>
                      <span className="text-xs font-semibold text-accent hover:underline cursor-pointer">
                        Book Slot →
                      </span>
                    </Link>
                  </div>
                </CardContent>
              </Card>
            ))}
          </div>
        </div>
      </section>

      {/* Role Benefits: Customer, Barber, Shop Owner */}
      <section className="py-16 md:py-24 px-6 border-b bg-background">
        <div className="max-w-6xl mx-auto space-y-12">
          <div className="text-center max-w-2xl mx-auto space-y-3">
            <h2 className="text-3xl md:text-4xl font-bold tracking-tight text-foreground">
              Built for Everyone in the Shop
            </h2>
            <p className="text-muted-foreground text-sm sm:text-base">
              A single unified ecosystem that makes the visit delightful for customers and effortless for staff.
            </p>
          </div>

          <div className="grid grid-cols-1 md:grid-cols-3 gap-8">
            {/* Customer Column */}
            <div className="bg-card p-6 rounded-2xl border space-y-4">
              <div className="h-10 w-10 rounded-lg bg-blue-500/10 text-blue-600 dark:text-blue-400 flex items-center justify-center font-bold">
                <Clock className="h-5 w-5" />
              </div>
              <h3 className="text-lg font-bold text-foreground">For Clients</h3>
              <ul className="space-y-2.5 text-xs text-muted-foreground">
                <li className="flex items-start gap-2">
                  <Check className="h-4 w-4 text-emerald-500 shrink-0 mt-0.5" />
                  <span>Real-time position countdown on your personal screen.</span>
                </li>
                <li className="flex items-start gap-2">
                  <Check className="h-4 w-4 text-emerald-500 shrink-0 mt-0.5" />
                  <span>Automated alerts when your barber chair is ready.</span>
                </li>
                <li className="flex items-start gap-2">
                  <Check className="h-4 w-4 text-emerald-500 shrink-0 mt-0.5" />
                  <span>Transparent cancellation and rescheduling policies.</span>
                </li>
              </ul>
            </div>

            {/* Barber Column */}
            <div className="bg-card p-6 rounded-2xl border space-y-4">
              <div className="h-10 w-10 rounded-lg bg-accent/15 text-accent flex items-center justify-center font-bold">
                <Scissors className="h-5 w-5" />
              </div>
              <h3 className="text-lg font-bold text-foreground">For Barbers</h3>
              <ul className="space-y-2.5 text-xs text-muted-foreground">
                <li className="flex items-start gap-2">
                  <Check className="h-4 w-4 text-emerald-500 shrink-0 mt-0.5" />
                  <span>One-click serve, complete, or transfer customers between chairs.</span>
                </li>
                <li className="flex items-start gap-2">
                  <Check className="h-4 w-4 text-emerald-500 shrink-0 mt-0.5" />
                  <span>Pause walk-ins with a toggle when stepping out for lunch.</span>
                </li>
                <li className="flex items-start gap-2">
                  <Check className="h-4 w-4 text-emerald-500 shrink-0 mt-0.5" />
                  <span>Automated no-show transitions so your chair never sits idle.</span>
                </li>
              </ul>
            </div>

            {/* Admin Column */}
            <div className="bg-card p-6 rounded-2xl border space-y-4">
              <div className="h-10 w-10 rounded-lg bg-emerald-500/10 text-emerald-600 dark:text-emerald-400 flex items-center justify-center font-bold">
                <Users className="h-5 w-5" />
              </div>
              <h3 className="text-lg font-bold text-foreground">For Shop Owners</h3>
              <ul className="space-y-2.5 text-xs text-muted-foreground">
                <li className="flex items-start gap-2">
                  <Check className="h-4 w-4 text-emerald-500 shrink-0 mt-0.5" />
                  <span>Bird&apos;s-eye live view of all chairs, queues, and shop volume.</span>
                </li>
                <li className="flex items-start gap-2">
                  <Check className="h-4 w-4 text-emerald-500 shrink-0 mt-0.5" />
                  <span>Full control over service catalogue, pricing, and staff roles.</span>
                </li>
                <li className="flex items-start gap-2">
                  <Check className="h-4 w-4 text-emerald-500 shrink-0 mt-0.5" />
                  <span>Zero crowded waiting room chaos; higher customer retention.</span>
                </li>
              </ul>
            </div>
          </div>
        </div>
      </section>

      {/* Pre-Footer Action Banner */}
      <section className="py-16 px-6 bg-gradient-to-b from-background to-card/50">
        <div className="max-w-4xl mx-auto rounded-3xl bg-primary text-primary-foreground p-8 sm:p-12 text-center space-y-6 shadow-2xl relative overflow-hidden">
          <div
            className="absolute top-0 right-0 w-80 h-80 bg-accent/20 rounded-full blur-3xl pointer-events-none"
            aria-hidden="true"
          />
          <div className="relative z-10 space-y-4 max-w-2xl mx-auto">
            <h2 className="text-3xl sm:text-4xl font-extrabold tracking-tight">
              Ready for a smarter barbershop visit?
            </h2>
            <p className="text-primary-foreground/80 text-sm sm:text-base leading-relaxed">
              Join the live queue right now from your phone, watch your timer countdown, and walk in when the chair is ready.
            </p>
            <div className="pt-2 flex flex-col sm:flex-row gap-3 justify-center">
              {isAuthenticated ? (
                <Link href={getDashboardPath()}>
                  <Button size="lg" className="h-12 px-8 bg-accent text-accent-foreground hover:bg-accent/90 font-bold shadow-md">
                    Open Dashboard <ArrowRight className="ml-2 h-4 w-4" />
                  </Button>
                </Link>
              ) : (
                <>
                  <Link href="/register">
                    <Button size="lg" className="h-12 px-8 bg-accent text-accent-foreground hover:bg-accent/90 font-bold shadow-md">
                      Get Started Today
                    </Button>
                  </Link>
                  <Link href="/login">
                    <Button variant="outline" size="lg" className="h-12 px-8 border-primary-foreground/30 text-primary-foreground hover:bg-primary-foreground/10 font-medium">
                      Barber Login
                    </Button>
                  </Link>
                </>
              )}
            </div>
          </div>
        </div>
      </section>

      {/* Production-Ready Reusable Footer */}
      <SiteFooter />
    </div>
  );
}
