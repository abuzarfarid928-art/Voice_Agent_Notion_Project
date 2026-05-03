import { Link, useLocation } from "wouter";
import { LayoutDashboard, MessageSquare, Phone, Settings, Activity, Menu } from "lucide-react";
import { cn } from "@/lib/utils";
import { Button } from "@/components/ui/button";
import { Sheet, SheetContent, SheetTrigger } from "@/components/ui/sheet";

export function Layout({ children }: { children: React.ReactNode }) {
  const [location] = useLocation();

  const navigation = [
    { name: "Overview", href: "/", icon: LayoutDashboard },
    { name: "Conversations", href: "/conversations", icon: MessageSquare },
    { name: "Call Monitor", href: "/calls", icon: Phone },
    { name: "System Setup", href: "/setup", icon: Settings },
  ];

  const NavLinks = () => (
    <>
      <div className="p-6 border-b border-border flex items-center gap-3">
        <div className="bg-primary/20 p-2 rounded-lg text-primary">
          <Activity size={24} />
        </div>
        <span className="font-semibold text-lg tracking-tight text-foreground">Agent Ops</span>
      </div>
      <nav className="flex-1 p-4 space-y-1.5">
        {navigation.map((item) => {
          const isActive = location === item.href || (item.href !== "/" && location.startsWith(item.href));
          return (
            <Link key={item.name} href={item.href} className={cn(
              "flex items-center gap-3 px-3 py-2.5 rounded-md text-sm font-medium transition-all",
              isActive ? "bg-primary text-primary-foreground shadow-sm" : "text-muted-foreground hover:bg-secondary/80 hover:text-foreground"
            )}>
              <item.icon size={18} className={cn(isActive ? "text-primary-foreground" : "text-muted-foreground")} />
              {item.name}
            </Link>
          );
        })}
      </nav>
    </>
  );

  return (
    <div className="flex min-h-screen w-full bg-background text-foreground selection:bg-primary/30">
      <aside className="w-64 border-r border-border bg-sidebar flex-col hidden md:flex">
        <NavLinks />
      </aside>
      
      <main className="flex-1 flex flex-col h-screen overflow-y-auto">
        <div className="md:hidden p-4 border-b border-border bg-card flex items-center gap-4 sticky top-0 z-10">
          <Sheet>
            <SheetTrigger asChild>
              <Button variant="ghost" size="icon" className="md:hidden text-foreground">
                <Menu size={24} />
              </Button>
            </SheetTrigger>
            <SheetContent side="left" className="p-0 w-64 bg-sidebar">
              <div className="flex flex-col h-full">
                <NavLinks />
              </div>
            </SheetContent>
          </Sheet>
          <span className="font-semibold tracking-tight">Agent Ops</span>
        </div>
        <div className="p-4 md:p-8 flex-1 max-w-6xl mx-auto w-full animate-in fade-in duration-300 slide-in-from-bottom-4">
          {children}
        </div>
      </main>
    </div>
  );
}