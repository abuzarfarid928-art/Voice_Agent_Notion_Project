import { useParams, Link, useLocation } from "wouter";
import { useGetConversation, getGetConversationQueryKey, useDeleteConversation } from "@workspace/api-client-react";
import { formatPhoneNumber, formatDate } from "@/lib/format";
import { Button } from "@/components/ui/button";
import { Card } from "@/components/ui/card";
import { ScrollArea } from "@/components/ui/scroll-area";
import { Badge } from "@/components/ui/badge";
import { Skeleton } from "@/components/ui/skeleton";
import { ArrowLeft, Trash2, User, Bot, AlertCircle } from "lucide-react";
import { cn } from "@/lib/utils";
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
import { toast } from "sonner";
import { useQueryClient } from "@tanstack/react-query";

export default function ConversationDetail() {
  const params = useParams();
  const sessionId = params.sessionId as string;
  const [, setLocation] = useLocation();
  const queryClient = useQueryClient();

  const { data: conv, isLoading, isError } = useGetConversation(sessionId, {
    query: {
      queryKey: getGetConversationQueryKey(sessionId),
      enabled: !!sessionId
    }
  });

  const deleteMutation = useDeleteConversation({
    mutation: {
      onSuccess: () => {
        toast.success("Conversation deleted");
        setLocation("/conversations");
      },
      onError: () => {
        toast.error("Failed to delete conversation");
      }
    }
  });

  if (isLoading) {
    return (
      <div className="space-y-6 h-[calc(100vh-6rem)] flex flex-col">
        <div className="flex items-center gap-4">
          <Skeleton className="h-10 w-10 rounded-md" />
          <div>
            <Skeleton className="h-8 w-48 mb-2" />
            <Skeleton className="h-4 w-32" />
          </div>
        </div>
        <Card className="flex-1 p-6">
          <div className="space-y-6">
            {[...Array(4)].map((_, i) => (
              <div key={i} className={cn("flex w-full", i % 2 === 0 ? "justify-end" : "justify-start")}>
                <Skeleton className={cn("h-16 w-64 rounded-2xl", i % 2 === 0 ? "rounded-tr-sm" : "rounded-tl-sm")} />
              </div>
            ))}
          </div>
        </Card>
      </div>
    );
  }

  if (isError || !conv) {
    return (
      <div className="flex flex-col items-center justify-center h-[60vh] text-center">
        <AlertCircle className="h-12 w-12 text-destructive mb-4" />
        <h2 className="text-2xl font-bold mb-2 text-foreground">Conversation not found</h2>
        <p className="text-muted-foreground mb-6">The session you are looking for may have been deleted or doesn't exist.</p>
        <Link href="/conversations">
          <Button variant="outline"><ArrowLeft className="mr-2 h-4 w-4" /> Back to list</Button>
        </Link>
      </div>
    );
  }

  return (
    <div className="space-y-6 h-full max-h-screen flex flex-col">
      <div className="flex items-start justify-between shrink-0">
        <div className="flex items-center gap-4">
          <Link href="/conversations">
            <Button variant="outline" size="icon" className="h-10 w-10">
              <ArrowLeft className="h-5 w-5 text-muted-foreground" />
            </Button>
          </Link>
          <div>
            <h1 className="text-2xl font-bold tracking-tight text-foreground flex items-center gap-3">
              {formatPhoneNumber(conv.userPhone)}
              <Badge variant="secondary" className="font-normal">{conv.messageCount} messages</Badge>
            </h1>
            <p className="text-sm text-muted-foreground mt-1">
              Started {formatDate(conv.conversationHistory[0]?.timestamp)} • Last updated {formatDate(conv.lastUpdated)}
            </p>
          </div>
        </div>
        
        <AlertDialog>
          <AlertDialogTrigger asChild>
            <Button variant="destructive" size="sm" className="hidden sm:flex">
              <Trash2 className="h-4 w-4 mr-2" /> Delete Chat
            </Button>
          </AlertDialogTrigger>
          <AlertDialogContent>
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
                onClick={() => deleteMutation.mutate({ sessionId: conv.sessionId })}
                disabled={deleteMutation.isPending}
              >
                {deleteMutation.isPending ? "Deleting..." : "Delete"}
              </AlertDialogAction>
            </AlertDialogFooter>
          </AlertDialogContent>
        </AlertDialog>
      </div>

      <Card className="flex-1 overflow-hidden border-border bg-card flex flex-col min-h-0 relative shadow-sm">
        <div className="bg-secondary/30 border-b border-border py-2 px-4 text-xs font-medium text-muted-foreground text-center uppercase tracking-wider shrink-0 z-10">
          End-to-end Chat History
        </div>
        <ScrollArea className="flex-1 p-6 relative">
          <div className="max-w-3xl mx-auto space-y-6 pb-6">
            {conv.conversationHistory.map((msg, idx) => {
              const isUser = msg.role === 'user';
              return (
                <div key={idx} className={cn("flex flex-col", isUser ? "items-end" : "items-start")}>
                  <div className={cn("flex items-center gap-2 mb-1.5 px-1", isUser ? "flex-row-reverse" : "flex-row")}>
                    <div className={cn(
                      "h-6 w-6 rounded-full flex items-center justify-center shrink-0",
                      isUser ? "bg-muted text-muted-foreground" : "bg-primary text-primary-foreground"
                    )}>
                      {isUser ? <User size={14} /> : <Bot size={14} />}
                    </div>
                    <span className="text-xs font-medium text-muted-foreground">
                      {isUser ? 'User' : 'AI Assistant'}
                    </span>
                    {msg.timestamp && (
                      <span className="text-[10px] text-muted-foreground/60">{formatDate(msg.timestamp)}</span>
                    )}
                  </div>
                  
                  <div className={cn(
                    "px-4 py-3 max-w-[85%] text-sm shadow-sm",
                    isUser 
                      ? "bg-secondary text-secondary-foreground rounded-2xl rounded-tr-sm" 
                      : "bg-primary text-primary-foreground rounded-2xl rounded-tl-sm"
                  )}>
                    <div className="whitespace-pre-wrap break-words">{msg.content}</div>
                  </div>
                </div>
              );
            })}
            {conv.conversationHistory.length === 0 && (
              <div className="text-center py-20 text-muted-foreground">
                <Bot className="h-12 w-12 mx-auto mb-4 opacity-20" />
                <p>No messages in this session yet.</p>
              </div>
            )}
          </div>
        </ScrollArea>
      </Card>
    </div>
  );
}