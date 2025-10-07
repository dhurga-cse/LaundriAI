import { useEffect, useState } from "react";
import { supabase } from "@/integrations/supabase/client";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import { ScrollArea } from "@/components/ui/scroll-area";
import { History, MapPin, Clock, Sparkles, Loader2 } from "lucide-react";
import { formatDistanceToNow } from "date-fns";

interface LostItem {
  id: string;
  description: string;
  classification: string;
  predicted_location: string;
  estimated_recovery_time: string;
  mood_score: number;
  ai_response: string;
  status: string;
  created_at: string;
}

const HistoryView = ({ userId }: { userId: string }) => {
  const [items, setItems] = useState<LostItem[]>([]);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    loadHistory();
  }, [userId]);

  const loadHistory = async () => {
    try {
      const { data, error } = await supabase
        .from('lost_items')
        .select('*')
        .eq('user_id', userId)
        .order('created_at', { ascending: false });

      if (error) throw error;
      setItems(data || []);
    } catch (error) {
      console.error('Error loading history:', error);
    } finally {
      setLoading(false);
    }
  };

  const getStatusColor = (status: string) => {
    switch (status) {
      case 'searching':
        return 'bg-primary/10 text-primary border-primary/20';
      case 'found':
        return 'bg-secondary/10 text-secondary border-secondary/20';
      case 'recovered':
        return 'bg-accent/10 text-accent border-accent/20';
      default:
        return 'bg-muted text-muted-foreground';
    }
  };

  if (loading) {
    return (
      <Card className="shadow-lg">
        <CardContent className="py-12 flex flex-col items-center gap-4">
          <Loader2 className="w-8 h-8 animate-spin text-primary" />
          <p className="text-muted-foreground">Loading your history...</p>
        </CardContent>
      </Card>
    );
  }

  if (items.length === 0) {
    return (
      <Card className="shadow-lg border-dashed border-2">
        <CardContent className="py-12 text-center space-y-2">
          <History className="w-12 h-12 mx-auto text-muted-foreground/40" />
          <p className="text-muted-foreground">No items reported yet</p>
          <p className="text-sm text-muted-foreground">
            Start by describing a lost item in the Chat tab!
          </p>
        </CardContent>
      </Card>
    );
  }

  return (
    <div className="space-y-4">
      <Card className="shadow-lg border-2">
        <CardHeader>
          <CardTitle className="flex items-center gap-2">
            <History className="w-5 h-5 text-primary" />
            Your Recovery History
          </CardTitle>
          <CardDescription>
            Track all the items TraceMate has helped you with
          </CardDescription>
        </CardHeader>
      </Card>

      <ScrollArea className="h-[600px] pr-4">
        <div className="space-y-4">
          {items.map((item) => (
            <Card 
              key={item.id} 
              className="shadow-md hover:shadow-lg transition-all border-l-4"
              style={{ 
                borderLeftColor: item.status === 'recovered' 
                  ? 'hsl(var(--secondary))' 
                  : item.status === 'found'
                  ? 'hsl(var(--accent))'
                  : 'hsl(var(--primary))' 
              }}
            >
              <CardHeader>
                <div className="flex items-start justify-between gap-4">
                  <div className="flex-1">
                    <CardTitle className="text-lg flex items-center gap-2">
                      <Sparkles className="w-4 h-4 text-accent" />
                      {item.classification || 'Unknown Item'}
                    </CardTitle>
                    <CardDescription className="mt-1">
                      {item.description.slice(0, 100)}
                      {item.description.length > 100 && '...'}
                    </CardDescription>
                  </div>
                  <Badge className={getStatusColor(item.status)} variant="outline">
                    {item.status}
                  </Badge>
                </div>
              </CardHeader>

              <CardContent className="space-y-3">
                <div className="grid grid-cols-1 md:grid-cols-2 gap-3 text-sm">
                  <div className="flex items-start gap-2">
                    <MapPin className="w-4 h-4 text-primary mt-0.5 flex-shrink-0" />
                    <div>
                      <p className="font-medium text-muted-foreground">Location</p>
                      <p className="text-foreground">{item.predicted_location}</p>
                    </div>
                  </div>

                  <div className="flex items-start gap-2">
                    <Clock className="w-4 h-4 text-accent mt-0.5 flex-shrink-0" />
                    <div>
                      <p className="font-medium text-muted-foreground">Recovery Time</p>
                      <p className="text-foreground">{item.estimated_recovery_time}</p>
                    </div>
                  </div>
                </div>

                {item.ai_response && (
                  <div className="p-3 rounded-lg bg-primary/5 border border-primary/20">
                    <p className="text-sm text-foreground">
                      💙 {item.ai_response}
                    </p>
                  </div>
                )}

                <p className="text-xs text-muted-foreground">
                  Reported {formatDistanceToNow(new Date(item.created_at), { addSuffix: true })}
                </p>
              </CardContent>
            </Card>
          ))}
        </div>
      </ScrollArea>
    </div>
  );
};

export default HistoryView;
