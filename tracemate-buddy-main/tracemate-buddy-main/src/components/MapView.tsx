import { useEffect, useState } from "react";
import { supabase } from "@/integrations/supabase/client";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import { MapPin, Loader2 } from "lucide-react";

interface LostItem {
  id: string;
  classification: string;
  predicted_location: string;
  status: string;
  mood_score: number;
}

const MapView = ({ userId }: { userId: string }) => {
  const [items, setItems] = useState<LostItem[]>([]);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    loadItems();
  }, [userId]);

  const loadItems = async () => {
    try {
      const { data, error } = await supabase
        .from('lost_items')
        .select('id, classification, predicted_location, status, mood_score')
        .eq('user_id', userId)
        .eq('status', 'searching')
        .order('created_at', { ascending: false });

      if (error) throw error;
      setItems(data || []);
    } catch (error) {
      console.error('Error loading items:', error);
    } finally {
      setLoading(false);
    }
  };

  if (loading) {
    return (
      <Card className="shadow-lg">
        <CardContent className="py-12 flex flex-col items-center gap-4">
          <Loader2 className="w-8 h-8 animate-spin text-primary" />
          <p className="text-muted-foreground">Loading map data...</p>
        </CardContent>
      </Card>
    );
  }

  return (
    <div className="space-y-4">
      <Card className="shadow-lg border-2">
        <CardHeader>
          <CardTitle className="flex items-center gap-2">
            <MapPin className="w-5 h-5 text-primary" />
            Predicted Recovery Zones
          </CardTitle>
          <CardDescription>
            Visual map of where your items are likely to be found
          </CardDescription>
        </CardHeader>
        <CardContent>
          {/* Map placeholder - In a real app, integrate with Google Maps or Mapbox */}
          <div className="relative aspect-video rounded-lg bg-gradient-to-br from-primary/10 via-accent/5 to-secondary/10 border-2 border-dashed overflow-hidden">
            <div className="absolute inset-0 flex items-center justify-center">
              <div className="text-center space-y-2">
                <MapPin className="w-12 h-12 mx-auto text-primary/40" />
                <p className="text-muted-foreground">Interactive map coming soon!</p>
                <p className="text-sm text-muted-foreground">
                  This will show predicted locations on a real map
                </p>
              </div>
            </div>
            
            {/* Animated location markers */}
            {items.slice(0, 3).map((item, index) => (
              <div
                key={item.id}
                className="absolute animate-pulse"
                style={{
                  left: `${20 + index * 30}%`,
                  top: `${30 + index * 20}%`,
                  animationDelay: `${index * 0.3}s`,
                }}
              >
                <div className="relative">
                  <div className="absolute inset-0 bg-primary/20 rounded-full animate-ping" 
                       style={{ animationDuration: '2s', animationDelay: `${index * 0.3}s` }} />
                  <MapPin className="w-8 h-8 text-primary relative z-10" fill="currentColor" />
                </div>
              </div>
            ))}
          </div>
        </CardContent>
      </Card>

      {/* Location List */}
      <Card className="shadow-lg">
        <CardHeader>
          <CardTitle className="text-lg">Active Search Locations</CardTitle>
        </CardHeader>
        <CardContent>
          {items.length === 0 ? (
            <p className="text-center py-8 text-muted-foreground">
              No active searches at the moment
            </p>
          ) : (
            <div className="space-y-3">
              {items.map((item, index) => (
                <div
                  key={item.id}
                  className="flex items-center justify-between p-4 rounded-lg bg-muted/30 border hover:bg-muted/50 transition-all"
                >
                  <div className="flex items-center gap-3">
                    <div className="w-8 h-8 rounded-full bg-primary/10 flex items-center justify-center">
                      <span className="text-sm font-bold text-primary">{index + 1}</span>
                    </div>
                    <div>
                      <p className="font-medium">{item.classification}</p>
                      <p className="text-sm text-muted-foreground flex items-center gap-1">
                        <MapPin className="w-3 h-3" />
                        {item.predicted_location}
                      </p>
                    </div>
                  </div>
                  <Badge 
                    variant="outline" 
                    className="bg-secondary/10 text-secondary border-secondary/20"
                  >
                    {item.mood_score}% confidence
                  </Badge>
                </div>
              ))}
            </div>
          )}
        </CardContent>
      </Card>
    </div>
  );
};

export default MapView;
