import { useState } from "react";
import { Link } from "wouter";
import { useListConversations, getListConversationsQueryKey, useDeleteConversation } from "@workspace/api-client-react";
import { formatPhoneNumber, formatTimeAgo } from "@/lib/format";
import { Input } from "@/components/ui/input";
import { Button } from "@/components/ui/button";
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from "@/components/ui/table";
import { Card } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import { Skeleton } from "@/components/ui/skeleton";
import { Search, Trash2, ArrowRight, MessageSquare, AlertCircle } from "lucide-react";
import { useDebounce } from "@/hooks/use-debounce";
import {
  AlertDialog,
  AlertDialogAction,
  AlertDialogCancel,
  AlertDialogContent,
  AlertDialogDescription,
  AlertDialogFooter,
  AlertDialogHeader,
  AlertDialogTitle,
  AlertDialogTrigger,
} from "@/components/ui/alert-dialog";
import { useQueryClient } from "@tanstack/react-query";
import { toast } from "sonner";

// Simple debounce hook for local use
function useLocalDebounce<T>(value: T, delay: number): T {
  const [debouncedValue, setDebouncedValue] = useState<T>(value);
  import("react").then((React) => {
    React.useEffect(() => {
      const handler = setTimeout(() => setDebouncedValue(value), delay);
      return () => clearTimeout(handler);
    }, [value, delay]);
  });
  return debouncedValue;
}

export default function Conversations() {
  const [search, setSearch] = useState("");
  const debouncedSearch = useLocalDebounce(search, 500);
  const queryClient = useQueryClient();

  const { data, isLoading, isError } = useListConversations({
    query: {
      queryKey: getListConversationsQueryKey({ search: debouncedSearch }),
    }
  });

  const deleteMutation = useDeleteConversation({
    mutation: {
      onSuccess: () => {
        toast.success("Conversation deleted");
        queryClient.invalidateQueries({ queryKey: getListConversationsQueryKey({ search: debouncedSearch }) });
      },
      onError: () => {
        toast.error("Failed to delete conversation");
      }
    }
  });

  return (
    <div className="space-y-6">
      <div className="flex flex-col sm:flex-row justify-between items-start sm:items-center gap-4">
        <div>
          <h1 className="text-3xl font-bold tracking-tight text-foreground">Conversations</h1>
          <p className="text-muted-foreground mt-1">Manage and review WhatsApp chat sessions.</p>
        </div>
        <div className="relative w-full sm:w-72">
          <Search className="absolute left-3 top-1/2 -translate-y-1/2 h-4 w-4 text-muted-foreground" />
          <Input 
            placeholder="Search phone number..." 
            value={search}
            onChange={(e) => setSearch(e.target.value)}
            className="pl-9 bg-card border-border"
          />
        </div>
      </div>

      <Card className="border-border bg-card overflow-hidden">
        <Table>
          <TableHeader className="bg-secondary/50">
            <TableRow>
              <TableHead className="w-[180px]">User</TableHead>
              <TableHead className="hidden md:table-cell">Last Message</TableHead>
              <TableHead className="w-[120px] text-right">Messages</TableHead>
              <TableHead className="w-[150px] text-right">Last Updated</TableHead>
              <TableHead className="w-[100px] text-right">Actions</TableHead>
            </TableRow>
          </TableHeader>
          <TableBody>
            {isLoading ? (
              [...Array(5)].map((_, i) => (
                <TableRow key={i}>
                  <TableCell><Skeleton className="h-5 w-32" /></TableCell>
                  <TableCell className="hidden md:table-cell"><Skeleton className="h-5 w-full max-w-md" /></TableCell>
                  <TableCell className="text-right"><Skeleton className="h-5 w-8 ml-auto" /></TableCell>
                  <TableCell className="text-right"><Skeleton className="h-5 w-20 ml-auto" /></TableCell>
                  <TableCell><Skeleton className="h-8 w-8 ml-auto" /></TableCell>
                </TableRow>
              ))
            ) : isError ? (
              <TableRow>
                <TableCell colSpan={5} className="h-32 text-center text-muted-foreground">
                  <div className="flex flex-col items-center justify-center text-destructive">
                    <AlertCircle className="h-8 w-8 mb-2" />
                    <span>Failed to load conversations.</span>
                  </div>
                </TableCell>
              </TableRow>
            ) : data?.conversations.length === 0 ? (
              <TableRow>
                <TableCell colSpan={5} className="h-64 text-center">
                  <div className="flex flex-col items-center justify-center text-muted-foreground">
                    <MessageSquare className="h-12 w-12 mb-4 opacity-20" />
                    <p className="text-lg font-medium text-foreground">No conversations found</p>
                    <p className="text-sm mt-1">Waiting for your first WhatsApp message.</p>
                  </div>
                </TableCell>
              </TableRow>
            ) : (
              data?.conversations.map((conv) => {
                const lastMsg = conv.conversationHistory[conv.conversationHistory.length - 1];
                return (
                  <TableRow key={conv.sessionId} className="group hover:bg-secondary/20 cursor-pointer transition-colors">
                    <TableCell className="font-medium">
                      <Link href={`/conversations/${conv.sessionId}`} className="block">
                        {formatPhoneNumber(conv.userPhone)}
                      </Link>
                    </TableCell>
                    <TableCell className="hidden md:table-cell text-muted-foreground">
                      <Link href={`/conversations/${conv.sessionId}`} className="block truncate max-w-md">
                        {lastMsg ? (
                          <span className="flex items-center gap-2">
                            {lastMsg.role === 'assistant' ? (
                              <Badge variant="outline" className="text-[10px] uppercase tracking-wider py-0 px-1 border-primary text-primary bg-primary/10">AI</Badge>
                            ) : (
                              <Badge variant="outline" className="text-[10px] uppercase tracking-wider py-0 px-1 text-muted-foreground">User</Badge>
                            )}
                            <span className="truncate">{lastMsg.content}</span>
                          </span>
                        ) : (
                          <span className="italic text-muted-foreground/50">No messages</span>
                        )}
                      </Link>
                    </TableCell>
                    <TableCell className="text-right text-muted-foreground">
                      <Link href={`/conversations/${conv.sessionId}`} className="block">
                        {conv.messageCount}
                      </Link>
                    </TableCell>
                    <TableCell className="text-right text-muted-foreground whitespace-nowrap">
                      <Link href={`/conversations/${conv.sessionId}`} className="block text-sm">
                        {formatTimeAgo(conv.lastUpdated)}
                      </Link>
                    </TableCell>
                    <TableCell className="text-right">
                      <div className="flex items-center justify-end gap-2">
                        <Link href={`/conversations/${conv.sessionId}`}>
                          <Button variant="ghost" size="icon" className="h-8 w-8 text-muted-foreground group-hover:text-primary transition-colors">
                            <ArrowRight className="h-4 w-4" />
                          </Button>
                        </Link>
                        
                        <AlertDialog>
                          <AlertDialogTrigger asChild>
                            <Button variant="ghost" size="icon" className="h-8 w-8 text-muted-foreground hover:text-destructive hover:bg-destructive/10">
                              <Trash2 className="h-4 w-4" />
                            </Button>
                          </AlertDialogTrigger>
                          <AlertDialogContent className="border-border">
                            <AlertDialogHeader>
                              <AlertDialogTitle>Delete conversation?</AlertDialogTitle>
                              <AlertDialogDescription>
                                This will permanently delete the chat history for {formatPhoneNumber(conv.userPhone)}. This action cannot be undone.
                              </AlertDialogDescription>
                            </AlertDialogHeader>
                            <AlertDialogFooter>
                              <AlertDialogCancel>Cancel</AlertDialogCancel>
                              <AlertDialogAction 
                                className="bg-destructive text-destructive-foreground hover:bg-destructive/90"
                                onClick={(e) => {
                                  e.stopPropagation();
                                  deleteMutation.mutate({ sessionId: conv.sessionId });
                                }}
                              >
                                Delete
                              </AlertDialogAction>
                            </AlertDialogFooter>
                          </AlertDialogContent>
                        </AlertDialog>
                      </div>
                    </TableCell>
                  </TableRow>
                );
              })
            )}
          </TableBody>
        </Table>
      </Card>
    </div>
  );
}