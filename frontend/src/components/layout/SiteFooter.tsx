import { useState } from "react";
import { Link } from "wouter";
import { useAuth } from "@/hooks/use-auth";
import {
  Scissors,
  Clock,
  Calendar,
  Users,
  Phone,
  Mail,
  MapPin,
  ShieldCheck,
  HelpCircle,
  FileText,
  CheckCircle2,
  AlertTriangle,
  Info,
  Sparkles,
} from "lucide-react";
import {
  Dialog,
  DialogContent,
  DialogHeader,
  DialogTitle,
  DialogDescription,
} from "@/components/ui/dialog";
import { Button } from "@/components/ui/button";

export function SiteFooter() {
  const { user, isAuthenticated } = useAuth();
  const [activeModal, setActiveModal] = useState<"cancellation" | "howItWorks" | "contact" | "terms" | null>(null);

  const getDashboardLink = () => {
    if (!user) return "/login";
    if (user.role === "admin") return "/admin";
    if (user.role === "barber") return "/barber";
    return "/customer";
  };

  return (
    <>
      <footer className="border-t bg-card text-card-foreground mt-auto">
        {/* Top Feature Bar */}
        <div className="border-b bg-muted/40 py-4 px-6">
          <div className="max-w-6xl mx-auto flex flex-wrap items-center justify-between gap-4 text-sm">
            <div className="flex items-center gap-2">
              <span className="relative flex h-2.5 w-2.5">
                <span className="animate-ping absolute inline-flex h-full w-full rounded-full bg-emerald-400 opacity-75"></span>
                <span className="relative inline-flex rounded-full h-2.5 w-2.5 bg-emerald-500"></span>
              </span>
              <span className="font-medium text-foreground">Shop Status:</span>
              <span className="text-muted-foreground">Open Today • 9:00 AM – 9:00 PM</span>
            </div>
            <div className="flex items-center gap-6 text-muted-foreground text-xs sm:text-sm">
              <span className="flex items-center gap-1.5">
                <CheckCircle2 className="h-4 w-4 text-emerald-500" /> Real-time Queue Tracking
              </span>
              <span className="flex items-center gap-1.5 hidden sm:flex">
                <CheckCircle2 className="h-4 w-4 text-emerald-500" /> Instant SMS & Socket Updates
              </span>
              <span className="flex items-center gap-1.5">
                <CheckCircle2 className="h-4 w-4 text-emerald-500" /> Verified Barbers
              </span>
            </div>
          </div>
        </div>

        {/* Main Footer Content */}
        <div className="max-w-6xl mx-auto px-6 py-12">
          <div className="grid grid-cols-1 md:grid-cols-4 gap-8">
            {/* Col 1: Brand & Tagline */}
            <div className="space-y-4 md:col-span-1">
              <Link href="/">
                <div className="flex items-center gap-2 font-bold text-xl cursor-pointer">
                  <Scissors className="h-6 w-6 text-accent" />
                  <span className="tracking-tight">TrimTrack</span>
                </div>
              </Link>
              <p className="text-sm text-muted-foreground leading-relaxed">
                Modern salon and barbershop queue management. Real-time wait calculations, seamless walk-in lines, and priority booking.
              </p>
              <div className="pt-2">
                {isAuthenticated ? (
                  <div className="rounded-lg bg-accent/10 border border-accent/20 p-3 text-xs">
                    <p className="font-semibold text-accent-foreground flex items-center gap-1">
                      <Sparkles className="h-3.5 w-3.5 text-accent" /> Logged in as {user?.name}
                    </p>
                    <p className="text-muted-foreground capitalize mt-0.5">Role: {user?.role}</p>
                    <Link href={getDashboardLink()}>
                      <Button size="sm" className="mt-2 w-full text-xs h-7">
                        Go to {user?.role} Dashboard
                      </Button>
                    </Link>
                  </div>
                ) : (
                  <div className="flex items-center gap-2">
                    <Link href="/login">
                      <Button variant="outline" size="sm" className="text-xs">
                        Sign In
                      </Button>
                    </Link>
                    <Link href="/register">
                      <Button size="sm" className="text-xs">
                        Get Started
                      </Button>
                    </Link>
                  </div>
                )}
              </div>
            </div>

            {/* Col 2: Navigation & Services */}
            <div>
              <h3 className="font-semibold text-sm tracking-wider uppercase text-foreground mb-4">
                Navigation
              </h3>
              <ul className="space-y-2.5 text-sm text-muted-foreground">
                {isAuthenticated ? (
                  <>
                    {user?.role === "customer" && (
                      <>
                        <li>
                          <Link href="/customer" className="hover:text-foreground transition-colors flex items-center gap-1.5">
                            <Clock className="h-3.5 w-3.5" /> My Queue Status
                          </Link>
                        </li>
                        <li>
                          <Link href="/customer/book" className="hover:text-foreground transition-colors flex items-center gap-1.5">
                            <Calendar className="h-3.5 w-3.5" /> Book an Appointment
                          </Link>
                        </li>
                        <li>
                          <Link href="/customer/bookings" className="hover:text-foreground transition-colors flex items-center gap-1.5">
                            <FileText className="h-3.5 w-3.5" /> My Past Bookings
                          </Link>
                        </li>
                      </>
                    )}
                    {user?.role === "barber" && (
                      <>
                        <li>
                          <Link href="/barber" className="hover:text-foreground transition-colors flex items-center gap-1.5">
                            <Users className="h-3.5 w-3.5" /> Barber Station Dashboard
                          </Link>
                        </li>
                        <li>
                          <Link href="/barber/queue" className="hover:text-foreground transition-colors flex items-center gap-1.5">
                            <Clock className="h-3.5 w-3.5" /> Manage Active Queue
                          </Link>
                        </li>
                      </>
                    )}
                    {user?.role === "admin" && (
                      <>
                        <li>
                          <Link href="/admin" className="hover:text-foreground transition-colors flex items-center gap-1.5">
                            Overview Dashboard
                          </Link>
                        </li>
                        <li>
                          <Link href="/admin/queue" className="hover:text-foreground transition-colors flex items-center gap-1.5">
                            Live Queues Monitor
                          </Link>
                        </li>
                        <li>
                          <Link href="/admin/users" className="hover:text-foreground transition-colors flex items-center gap-1.5">
                            Manage Staff & Users
                          </Link>
                        </li>
                        <li>
                          <Link href="/admin/services" className="hover:text-foreground transition-colors flex items-center gap-1.5">
                            Manage Services
                          </Link>
                        </li>
                      </>
                    )}
                  </>
                ) : (
                  <>
                    <li>
                      <Link href="/login" className="hover:text-foreground transition-colors flex items-center gap-1.5">
                        <Clock className="h-3.5 w-3.5" /> Join Live Queue
                      </Link>
                    </li>
                    <li>
                      <Link href="/login" className="hover:text-foreground transition-colors flex items-center gap-1.5">
                        <Calendar className="h-3.5 w-3.5" /> Book an Appointment
                      </Link>
                    </li>
                    <li>
                      <Link href="/login" className="hover:text-foreground transition-colors flex items-center gap-1.5">
                        <Users className="h-3.5 w-3.5" /> Barber Portal Login
                      </Link>
                    </li>
                  </>
                )}
                <li>
                  <button
                    type="button"
                    onClick={() => setActiveModal("howItWorks")}
                    className="hover:text-foreground transition-colors text-left flex items-center gap-1.5"
                  >
                    <Info className="h-3.5 w-3.5" /> How Queueing Works
                  </button>
                </li>
              </ul>
            </div>

            {/* Col 3: Shop Hours & Location */}
            <div>
              <h3 className="font-semibold text-sm tracking-wider uppercase text-foreground mb-4">
                Shop Information
              </h3>
              <div className="space-y-3 text-sm text-muted-foreground">
                <div className="flex items-start gap-2.5">
                  <Clock className="h-4 w-4 text-accent mt-0.5 shrink-0" />
                  <div>
                    <p className="font-medium text-foreground">Operating Hours</p>
                    <p className="text-xs">Monday – Sunday: 9:00 AM – 9:00 PM</p>
                    <p className="text-[11px] text-muted-foreground/75 mt-0.5">Appointments conclude before 9:00 PM</p>
                  </div>
                </div>
                <div className="flex items-start gap-2.5 pt-1">
                  <MapPin className="h-4 w-4 text-accent mt-0.5 shrink-0" />
                  <div>
                    <p className="font-medium text-foreground">Location</p>
                    <p className="text-xs">TrimTrack Barbershop & Studio</p>
                    <p className="text-xs">124 Downtown Blvd, Suite 4B</p>
                  </div>
                </div>
              </div>
            </div>

            {/* Col 4: Help, Policies & Support */}
            <div>
              <h3 className="font-semibold text-sm tracking-wider uppercase text-foreground mb-4">
                Policies & Help
              </h3>
              <ul className="space-y-2.5 text-sm text-muted-foreground">
                <li>
                  <button
                    type="button"
                    onClick={() => setActiveModal("cancellation")}
                    className="hover:text-foreground transition-colors text-left flex items-center gap-1.5 text-amber-600 dark:text-amber-400 font-medium"
                  >
                    <AlertTriangle className="h-3.5 w-3.5" /> Cancellation & Penalty Policy
                  </button>
                </li>
                <li>
                  <button
                    type="button"
                    onClick={() => setActiveModal("contact")}
                    className="hover:text-foreground transition-colors text-left flex items-center gap-1.5"
                  >
                    <Phone className="h-3.5 w-3.5" /> Front Desk & Support
                  </button>
                </li>
                <li>
                  <button
                    type="button"
                    onClick={() => setActiveModal("terms")}
                    className="hover:text-foreground transition-colors text-left flex items-center gap-1.5"
                  >
                    <ShieldCheck className="h-3.5 w-3.5" /> Terms & Privacy
                  </button>
                </li>
                <li>
                  <button
                    type="button"
                    onClick={() => setActiveModal("howItWorks")}
                    className="hover:text-foreground transition-colors text-left flex items-center gap-1.5"
                  >
                    <HelpCircle className="h-3.5 w-3.5" /> Frequently Asked Questions
                  </button>
                </li>
              </ul>
            </div>
          </div>

          {/* Bottom Copyright & Status */}
          <div className="border-t mt-10 pt-6 flex flex-col sm:flex-row items-center justify-between gap-4 text-xs text-muted-foreground">
            <p>© {new Date().getFullYear()} TrimTrack Inc. All rights reserved.</p>
            <div className="flex items-center gap-4">
              <span className="inline-flex items-center gap-1.5">
                <span className="h-2 w-2 rounded-full bg-emerald-500"></span>
                System v1.2.0 • Production Ready
              </span>
              <span>•</span>
              <button
                type="button"
                onClick={() => setActiveModal("cancellation")}
                className="hover:underline"
              >
                No-Show Policy
              </button>
              <span>•</span>
              <button
                type="button"
                onClick={() => setActiveModal("terms")}
                className="hover:underline"
              >
                Privacy
              </button>
            </div>
          </div>
        </div>
      </footer>

      {/* Policy Modals */}
      <FooterModals activeModal={activeModal} onClose={() => setActiveModal(null)} />
    </>
  );
}

interface DashboardFooterProps {
  user?: {
    name?: string;
    role?: string;
  } | null;
}

export function DashboardFooter({ user }: DashboardFooterProps) {
  const [activeModal, setActiveModal] = useState<"cancellation" | "howItWorks" | "contact" | "terms" | null>(null);

  return (
    <>
      <footer className="mt-auto border-t bg-card/60 backdrop-blur-sm px-4 py-4 md:px-8 text-xs text-muted-foreground rounded-t-lg">
        <div className="flex flex-col md:flex-row items-center justify-between gap-3">
          {/* Status & Identity */}
          <div className="flex flex-wrap items-center gap-3">
            <div className="flex items-center gap-1.5">
              <span className="relative flex h-2 w-2">
                <span className="animate-ping absolute inline-flex h-full w-full rounded-full bg-emerald-400 opacity-75"></span>
                <span className="relative inline-flex rounded-full h-2 w-2 bg-emerald-500"></span>
              </span>
              <span className="font-medium text-foreground">TrimTrack Live</span>
            </div>
            <span>•</span>
            <span className="hidden sm:inline">Operating Hours: 9:00 AM – 9:00 PM</span>
            <span className="hidden sm:inline">•</span>
            <span>
              Connected as <span className="font-medium text-foreground">{user?.name}</span> ({user?.role})
            </span>
          </div>

          {/* Quick Helpful Actions */}
          <div className="flex flex-wrap items-center gap-4 text-xs">
            <button
              type="button"
              onClick={() => setActiveModal("cancellation")}
              className="text-amber-600 dark:text-amber-400 hover:underline flex items-center gap-1"
            >
              <AlertTriangle className="h-3 w-3" /> Cancellation Policy
            </button>
            <span>•</span>
            <button
              type="button"
              onClick={() => setActiveModal("contact")}
              className="hover:text-foreground transition-colors flex items-center gap-1"
            >
              <Phone className="h-3 w-3" /> Front Desk Hotline
            </button>
            <span>•</span>
            <button
              type="button"
              onClick={() => setActiveModal("howItWorks")}
              className="hover:text-foreground transition-colors flex items-center gap-1"
            >
              <HelpCircle className="h-3 w-3" /> Help
            </button>
          </div>
        </div>
      </footer>

      {/* Policy Modals */}
      <FooterModals activeModal={activeModal} onClose={() => setActiveModal(null)} />
    </>
  );
}

interface FooterModalsProps {
  activeModal: "cancellation" | "howItWorks" | "contact" | "terms" | null;
  onClose: () => void;
}

export function FooterModals({ activeModal, onClose }: FooterModalsProps) {
  return (
    <>
      {/* Cancellation & Penalty Policy Modal */}
      <Dialog open={activeModal === "cancellation"} onOpenChange={(open) => !open && onClose()}>
        <DialogContent className="max-w-md">
          <DialogHeader>
            <DialogTitle className="flex items-center gap-2 text-amber-600 dark:text-amber-400">
              <AlertTriangle className="h-5 w-5" /> Cancellation & Penalty Policy
            </DialogTitle>
            <DialogDescription>
              Please review our automated appointment and queue cancellation rules.
            </DialogDescription>
          </DialogHeader>
          <div className="space-y-4 text-sm pt-2">
            <div className="p-3 bg-amber-500/10 border border-amber-500/20 rounded-lg">
              <p className="font-semibold text-amber-700 dark:text-amber-300">
                Penalty Points Policy
              </p>
              <p className="text-xs text-muted-foreground mt-1">
                If an appointment is cancelled within <strong>20 minutes</strong> of scheduled start time or marked as a no-show, <strong>1 penalty point</strong> is automatically added to the customer profile.
              </p>
            </div>

            <div className="space-y-2">
              <h4 className="font-medium text-foreground">Key Guidelines:</h4>
              <ul className="list-disc pl-5 space-y-1.5 text-xs text-muted-foreground">
                <li>
                  <strong>Free Cancellation:</strong> Appointments cancelled at least 20 minutes in advance incur zero penalty points.
                </li>
                <li>
                  <strong>Walk-In Queue:</strong> You can leave the walk-in queue at any time before your turn begins with no penalty points.
                </li>
                <li>
                  <strong>No-Show Rule:</strong> If you are not present when called, the barber holds your slot for up to 10 minutes before recording a no-show.
                </li>
                <li>
                  <strong>Account Standing:</strong> Accumulating 3 penalty points will trigger a profile warning. Keep cancellations early to maintain good standing!
                </li>
              </ul>
            </div>

            <div className="pt-2 flex justify-end">
              <Button onClick={onClose} size="sm">
                Understood
              </Button>
            </div>
          </div>
        </DialogContent>
      </Dialog>

      {/* How Queueing Works Modal */}
      <Dialog open={activeModal === "howItWorks"} onOpenChange={(open) => !open && onClose()}>
        <DialogContent className="max-w-md">
          <DialogHeader>
            <DialogTitle className="flex items-center gap-2">
              <Clock className="h-5 w-5 text-accent" /> How TrimTrack Queueing Works
            </DialogTitle>
            <DialogDescription>
              Smart, dynamic wait calculation powered by real-time updates.
            </DialogDescription>
          </DialogHeader>
          <div className="space-y-4 text-sm pt-2">
            <div className="space-y-3">
              <div className="flex gap-3">
                <div className="h-6 w-6 rounded-full bg-accent/20 text-accent font-bold flex items-center justify-center shrink-0 text-xs">
                  1
                </div>
                <div>
                  <p className="font-medium text-foreground">Select a Barber or Auto-Assign</p>
                  <p className="text-xs text-muted-foreground">
                    Choose your favorite stylist, or select &quot;Any Barber&quot; to automatically get assigned to the shortest queue.
                  </p>
                </div>
              </div>

              <div className="flex gap-3">
                <div className="h-6 w-6 rounded-full bg-accent/20 text-accent font-bold flex items-center justify-center shrink-0 text-xs">
                  2
                </div>
                <div>
                  <p className="font-medium text-foreground">Dynamic Wait Calculations</p>
                  <p className="text-xs text-muted-foreground">
                    Estimated wait times adapt dynamically based on actual service durations and current chair occupancy.
                  </p>
                </div>
              </div>

              <div className="flex gap-3">
                <div className="h-6 w-6 rounded-full bg-accent/20 text-accent font-bold flex items-center justify-center shrink-0 text-xs">
                  3
                </div>
                <div>
                  <p className="font-medium text-foreground">Live Socket.IO Alerts</p>
                  <p className="text-xs text-muted-foreground">
                    Your screen updates live when your barber is ready. Please arrive at the station as soon as your status turns &quot;Serving&quot;.
                  </p>
                </div>
              </div>
            </div>

            <div className="pt-2 flex justify-end">
              <Button onClick={onClose} size="sm">
                Got it
              </Button>
            </div>
          </div>
        </DialogContent>
      </Dialog>

      {/* Contact & Support Modal */}
      <Dialog open={activeModal === "contact"} onOpenChange={(open) => !open && onClose()}>
        <DialogContent className="max-w-md">
          <DialogHeader>
            <DialogTitle className="flex items-center gap-2">
              <Phone className="h-5 w-5 text-accent" /> Front Desk & Support
            </DialogTitle>
            <DialogDescription>
              We are here to assist with queue adjustments, appointments, or special inquiries.
            </DialogDescription>
          </DialogHeader>
          <div className="space-y-4 text-sm pt-2">
            <div className="p-3 bg-muted rounded-lg space-y-2">
              <div className="flex items-center gap-2 text-foreground font-medium">
                <Phone className="h-4 w-4 text-accent" /> +1 (555) 874-6872
              </div>
              <div className="flex items-center gap-2 text-foreground font-medium">
                <Mail className="h-4 w-4 text-accent" /> support@trimtrack.com
              </div>
              <div className="flex items-center gap-2 text-muted-foreground text-xs">
                <Clock className="h-3.5 w-3.5 text-accent" /> Phone lines open Everyday: 8:30 AM – 9:00 PM
              </div>
            </div>

            <div className="text-xs text-muted-foreground">
              <p className="font-medium text-foreground mb-1">In-Shop Assistance:</p>
              <p>
                If your queue status does not update or you need to transfer to a different barber, simply visit the front counter or notify your barber directly.
              </p>
            </div>

            <div className="pt-2 flex justify-end">
              <Button onClick={onClose} size="sm">
                Close
              </Button>
            </div>
          </div>
        </DialogContent>
      </Dialog>

      {/* Terms & Privacy Modal */}
      <Dialog open={activeModal === "terms"} onOpenChange={(open) => !open && onClose()}>
        <DialogContent className="max-w-md">
          <DialogHeader>
            <DialogTitle className="flex items-center gap-2">
              <ShieldCheck className="h-5 w-5 text-accent" /> Terms & Privacy Notice
            </DialogTitle>
            <DialogDescription>
              How TrimTrack protects your data and manages appointments.
            </DialogDescription>
          </DialogHeader>
          <div className="space-y-3 text-xs text-muted-foreground pt-2">
            <div>
              <p className="font-medium text-foreground text-sm">Data Collection & Use</p>
              <p className="mt-0.5">
                We only store your name, email, and phone number to coordinate queue notifications and appointment reminders. We never share or sell personal information to third parties.
              </p>
            </div>
            <div>
              <p className="font-medium text-foreground text-sm">Real-time Service Sockets</p>
              <p className="mt-0.5">
                Queue state is synced via encrypted WebSockets to provide instant updates on estimated waiting times.
              </p>
            </div>
            <div>
              <p className="font-medium text-foreground text-sm">Account & Security</p>
              <p className="mt-0.5">
                Passwords are cryptographically salted and hashed. You may request account deletion or data export by contacting support@trimtrack.com.
              </p>
            </div>

            <div className="pt-2 flex justify-end">
              <Button onClick={onClose} size="sm">
                Accept
              </Button>
            </div>
          </div>
        </DialogContent>
      </Dialog>
    </>
  );
}
