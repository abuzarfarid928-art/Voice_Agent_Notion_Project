import { useGetSetupStatus, getGetSetupStatusQueryKey } from "@workspace/api-client-react";
import { Card, CardHeader, CardTitle, CardDescription, CardContent } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import { Progress } from "@/components/ui/progress";
import { Skeleton } from "@/components/ui/skeleton";
import { CheckCircle2, AlertTriangle, AlertCircle, ExternalLink, Key, Check, Info } from "lucide-react";
import {
  Accordion,
  AccordionContent,
  AccordionItem,
  AccordionTrigger,
} from "@/components/ui/accordion";
import { cn } from "@/lib/utils";

export default function Setup() {
  const { data: status, isLoading, isError } = useGetSetupStatus({
    query: {
      queryKey: getGetSetupStatusQueryKey(),
      refetchInterval: 10000 // Refresh every 10s while setting up
    }
  });

  if (isLoading) {
    return (
      <div className="space-y-6 max-w-4xl mx-auto">
        <div className="space-y-2">
          <Skeleton className="h-8 w-64" />
          <Skeleton className="h-4 w-96" />
        </div>
        <Card className="p-6">
          <Skeleton className="h-4 w-full mb-4" />
          <Skeleton className="h-2 w-full rounded-full" />
        </Card>
        <div className="space-y-4">
          {[...Array(5)].map((_, i) => (
            <Skeleton key={i} className="h-20 w-full" />
          ))}
        </div>
      </div>
    );
  }

  if (isError || !status) {
    return (
      <div className="flex flex-col items-center justify-center h-[50vh] text-center">
        <AlertCircle className="h-12 w-12 text-destructive mb-4" />
        <h2 className="text-xl font-semibold mb-2">Failed to load setup status</h2>
        <p className="text-muted-foreground">Unable to fetch configuration from the backend.</p>
      </div>
    );
  }

  const progressPercent = Math.round((status.configuredCount / status.totalCount) * 100);
  const isFullyConfigured = status.overall === 'complete';

  return (
    <div className="space-y-8 max-w-4xl mx-auto">
      <div>
        <h1 className="text-3xl font-bold tracking-tight text-foreground">System Setup</h1>
        <p className="text-muted-foreground mt-1">Configure integrations required for the AI Voice Agent.</p>
      </div>

      <Card className="border-border bg-card shadow-sm relative overflow-hidden">
        <div className={cn("absolute top-0 left-0 w-1.5 h-full", isFullyConfigured ? "bg-emerald-500" : "bg-amber-500")} />
        <CardHeader className="pb-4 pl-8">
          <div className="flex justify-between items-end">
            <div>
              <CardTitle className="text-xl">Configuration Status</CardTitle>
              <CardDescription className="mt-1">
                {status.configuredCount} of {status.totalCount} required services configured
              </CardDescription>
            </div>
            <Badge variant={isFullyConfigured ? "outline" : "secondary"} className={cn(
              "text-sm px-3 py-1",
              isFullyConfigured ? "text-emerald-500 border-emerald-500/50 bg-emerald-500/10" : "text-amber-500 bg-amber-500/10"
            )}>
              {isFullyConfigured ? "Ready for Production" : "Setup Incomplete"}
            </Badge>
          </div>
        </CardHeader>
        <CardContent className="pl-8 pb-6">
          <Progress value={progressPercent} className="h-2.5 w-full bg-secondary" indicatorClassName={isFullyConfigured ? "bg-emerald-500" : "bg-primary"} />
        </CardContent>
      </Card>

      <div className="space-y-4">
        <h2 className="text-lg font-semibold tracking-tight">Service Integrations</h2>
        
        <Accordion type="multiple" className="w-full space-y-4" defaultValue={status.services.filter(s => !s.configured).map(s => s.name)}>
          {status.services.map((service) => (
            <AccordionItem 
              key={service.name} 
              value={service.name} 
              className={cn(
                "border rounded-lg bg-card px-2 transition-colors",
                service.configured ? "border-border" : "border-amber-500/30 bg-amber-500/5"
              )}
            >
              <AccordionTrigger className="hover:no-underline px-4 py-4">
                <div className="flex items-center justify-between w-full pr-4">
                  <div className="flex items-center gap-3">
                    {service.configured ? (
                      <CheckCircle2 className="h-5 w-5 text-emerald-500 shrink-0" />
                    ) : (
                      <AlertTriangle className="h-5 w-5 text-amber-500 shrink-0" />
                    )}
                    <span className="font-semibold text-left">{service.name}</span>
                  </div>
                  {!service.configured && service.required && (
                    <Badge variant="destructive" className="uppercase text-[10px] px-1.5 py-0">Required</Badge>
                  )}
                </div>
              </AccordionTrigger>
              <AccordionContent className="px-4 pb-5 pt-1 border-t border-border/50">
                <div className="pt-4 space-y-6">
                  <p className="text-sm text-muted-foreground">{service.description}</p>
                  
                  <div className="space-y-3">
                    <h4 className="text-xs font-semibold uppercase tracking-wider text-muted-foreground flex items-center gap-2">
                      <Key size={14} /> Environment Variables
                    </h4>
                    <div className="grid gap-2">
                      {service.envVars.map((env) => (
                        <div key={env.key} className="flex items-start justify-between p-3 rounded-md bg-secondary/50 border border-border text-sm">
                          <div className="space-y-1 pr-4">
                            <code className="text-primary font-mono font-bold bg-primary/10 px-1.5 py-0.5 rounded text-[13px]">
                              {env.key}
                            </code>
                            <p className="text-muted-foreground text-xs">{env.description}</p>
                          </div>
                          {env.set ? (
                            <Badge variant="outline" className="bg-emerald-500/10 text-emerald-500 border-emerald-500/30 shrink-0">
                              <Check size={12} className="mr-1" /> Set
                            </Badge>
                          ) : (
                            <Badge variant="outline" className="bg-destructive/10 text-destructive border-destructive/30 shrink-0">
                              Missing
                            </Badge>
                          )}
                        </div>
                      ))}
                    </div>
                  </div>
                  
                  {!service.configured && (
                    <div className="bg-sidebar p-4 rounded-md border border-border text-sm flex gap-3 items-start">
                      <Info className="h-5 w-5 text-primary shrink-0 mt-0.5" />
                      <div className="text-muted-foreground">
                        <p className="font-medium text-foreground mb-1">How to configure</p>
                        To enable this service, you need to obtain the keys listed above from the provider's dashboard and add them to your Replit Secrets (the lock icon in the sidebar). After adding them, the system will automatically detect the changes.
                      </div>
                    </div>
                  )}
                </div>
              </AccordionContent>
            </AccordionItem>
          ))}
        </Accordion>
      </div>
    </div>
  );
}