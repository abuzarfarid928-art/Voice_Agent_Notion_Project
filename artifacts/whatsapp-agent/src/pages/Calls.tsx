import { useState } from "react";
import { useListCalls, getListCallsQueryKey, useBlockPhone, useUnblockPhone } from "@workspace/api-client-react";
import { formatPhoneNumber, formatTimeAgo, formatDate } from "@/lib/format";
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from "@/components/ui/table";
import { Card, CardHeader, CardTitle, CardDescription, CardContent } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import { Skeleton } from "@/components/ui/skeleton";
import { PhoneOff, PhoneForwarded, ShieldAlert, Activity, Search } from "lucide-react";
import { Button } from "@/components/ui/button";
import { toast } from "sonner";
import { useQueryClient } from "@tanstack/react-query";
import { Input } from "@/components/ui/input";

export default function Calls() {
  const [filterBlocked, setFilterBlocked] = useState<boolean | undefined>(undefined);
  const queryClient = useQueryClient();

  const { data, isLoading, isError } = useListCalls({
    query: {
      queryKey: getListCallsQueryKey({ blocked: filterBlocked }),
      refetchInterval: 15000 // Refresh often to see active rate limits
    }
  });

  const blockMutation = useBlockPhone({
    mutation: {
      onSuccess: (data) => {
        toast.success(`Blocked ${formatPhoneNumber(data.phoneNumber)}`);
        queryClient.invalidateQueries({ queryKey: getListCallsQueryKey() });
      },
      onError: () => toast.error("Failed to block number")
    }
  });

  const unblockMutation = useUnblockPhone({
    mutation: {
      onSuccess: (data) => {
        toast.success(`Unblocked ${formatPhoneNumber(data.phoneNumber)}`);
        queryClient.invalidateQueries({ queryKey: getListCallsQueryKey() });
      },
      onError: () => toast.error("Failed to unblock number")
    }
  });

  return (
    <div className="space-y-6">
      <div className="flex flex-col sm:flex-row justify-between items-start sm:items-center gap-4">
        <div>
          <h1 className="text-3xl font-bold tracking-tight text-foreground">Call Monitor</h1>
          <p className="text-muted-foreground mt-1">Manage rate limits and active voice calls.</p>
        </div>
        <div className="flex bg-secondary/50 p-1 rounded-md">
          <Button 
            variant={filterBlocked === undefined ? "secondary" : "ghost"} 
            size="sm"
            onClick={() => setFilterBlocked(undefined)}
            className="text-sm h-8"
          >
            All Activity
          </Button>
          <Button 
            variant={filterBlocked === true ? "secondary" : "ghost"} 
            size="sm"
            onClick={() => setFilterBlocked(true)}
            className="text-sm h-8 text-destructive"
          >
            Blocked Only
          </Button>
        </div>
      </div>

      <div className="grid gap-6 md:grid-cols-3">
        <Card className="md:col-span-2 border-border shadow-sm">
          <Table>
            <TableHeader className="bg-secondary/30">
              <TableRow>
                <TableHead>Phone Number</TableHead>
                <TableHead className="text-center">Call Count</TableHead>
                <TableHead>Last Call</TableHead>
                <TableHead>Status</TableHead>
                <TableHead className="text-right">Action</TableHead>
              </TableRow>
            </TableHeader>
            <TableBody>
              {isLoading ? (
                [...Array(5)].map((_, i) => (
                  <TableRow key={i}>
                    <TableCell><Skeleton className="h-5 w-32" /></TableCell>
                    <TableCell className="text-center"><Skeleton className="h-5 w-8 mx-auto" /></TableCell>
                    <TableCell><Skeleton className="h-5 w-24" /></TableCell>
                    <TableCell><Skeleton className="h-6 w-16 rounded-full" /></TableCell>
                    <TableCell><Skeleton className="h-8 w-20 ml-auto" /></TableCell>
                  </TableRow>
                ))
              ) : isError ? (
                <TableRow>
                  <TableCell colSpan={5} className="h-32 text-center text-muted-foreground">
                    Failed to load call monitor data.
                  </TableCell>
                </TableRow>
              ) : data?.calls.length === 0 ? (
                <TableRow>
                  <TableCell colSpan={5} className="h-48 text-center text-muted-foreground">
                    <PhoneForwarded className="h-10 w-10 mx-auto mb-3 opacity-20" />
                    No call records found.
                  </TableCell>
                </TableRow>
              ) : (
                data?.calls.map((call) => (
                  <TableRow key={call.phoneNumber} className="hover:bg-secondary/10 transition-colors">
                    <TableCell className="font-medium font-mono text-sm">
                      {formatPhoneNumber(call.phoneNumber)}
                    </TableCell>
                    <TableCell className="text-center">
                      <Badge variant={call.callCount > 3 ? "destructive" : "secondary"} className="font-mono">
                        {call.callCount}
                      </Badge>
                    </TableCell>
                    <TableCell className="text-sm text-muted-foreground whitespace-nowrap">
                      {call.lastCallTime ? formatTimeAgo(call.lastCallTime) : "Unknown"}
                    </TableCell>
                    <TableCell>
                      {call.blocked ? (
                        <Badge variant="destructive" className="bg-destructive/10 text-destructive border-destructive/20 hover:bg-destructive/20">Blocked</Badge>
                      ) : (
                        <Badge variant="outline" className="text-emerald-500 border-emerald-500/30 bg-emerald-500/5">Active</Badge>
                      )}
                    </TableCell>
                    <TableCell className="text-right">
                      {call.blocked ? (
                        <Button 
                          variant="outline" 
                          size="sm"
                          className="h-8 text-xs"
                          onClick={() => unblockMutation.mutate({ phoneNumber: call.phoneNumber })}
                          disabled={unblockMutation.isPending}
                        >
                          <PhoneForwarded className="h-3.5 w-3.5 mr-1.5" />
                          Unblock
                        </Button>
                      ) : (
                        <Button 
                          variant="ghost" 
                          size="sm"
                          className="h-8 text-xs text-muted-foreground hover:text-destructive hover:bg-destructive/10"
                          onClick={() => blockMutation.mutate({ phoneNumber: call.phoneNumber })}
                          disabled={blockMutation.isPending}
                        >
                          <PhoneOff className="h-3.5 w-3.5 mr-1.5" />
                          Block
                        </Button>
                      )}
                    </TableCell>
                  </TableRow>
                ))
              )}
            </TableBody>
          </Table>
        </Card>

        <div className="space-y-6">
          <Card className="border-border bg-sidebar/50 shadow-sm border-dashed">
            <CardHeader className="pb-3">
              <CardTitle className="text-lg flex items-center gap-2">
                <ShieldAlert className="h-5 w-5 text-primary" />
                Rate Limiting
              </CardTitle>
            </CardHeader>
            <CardContent className="text-sm text-muted-foreground space-y-3">
              <p>The system automatically monitors incoming calls to prevent abuse and API spam.</p>
              <div className="bg-background p-3 rounded-md border border-border">
                <div className="font-semibold text-foreground mb-1">Current Rules:</div>
                <ul className="list-disc pl-4 space-y-1">
                  <li>Max 5 calls per hour per number</li>
                  <li>Auto-block triggered on 6th call</li>
                  <li>Blocks are persistent until manually lifted</li>
                </ul>
              </div>
            </CardContent>
          </Card>
        </div>
      </div>
    </div>
  );
}