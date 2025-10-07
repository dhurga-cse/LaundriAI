import { useState } from "react";
import { supabase } from "@/integrations/supabase/client";
import { Button } from "@/components/ui/button";
import { Textarea } from "@/components/ui/textarea";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { useToast } from "@/hooks/use-toast";
import { Loader2, Send, Sparkles, Heart, MapPin, Clock, Smile } from "lucide-react";
import { Progress } from "@/components/ui/progress";

interface ClassificationResult {
  classification: string;
  predicted_location: string;
  estimated_recovery_time: string;
  mood_score: number;
  encouragement: string;
  item_id: string;
}

const ChatInterface = ({ userId }: { userId: string }) => {
  const { toast } = useToast();
  const [description, setDescription] = useState("");
  const [isLoading, setIsLoading] = useState(false);
  const [result, setResult] = useState<ClassificationResult | null>(null);

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!description.trim()) return;

    setIsLoading(true);
    setResult(null);

    try {
      const { data, error } = await supabase.functions.invoke('classify-item', {
        body: { description: description.trim() }
      });

      if (error) {
        if (error.message.includes('429')) {
          toast({
            title: "Slow down there!",
            description: "Too many requests. Please wait a moment and try again.",
            variant: "destructive",
          });
        } else if (error.message.includes('402')) {
          toast({
            title: "Service Unavailable",
            description: "AI credits depleted. Please contact support.",
            variant: "destructive",
          });
        } else {
          throw error;
        }
        return;
      }

      setResult(data);
      setDescription("");

      toast({
        title: "Analysis Complete!",
        description: "TraceMate has analyzed your lost item 💙",
      });
    } catch (error) {
      console.error('Classification error:', error);
      toast({
        title: "Oops!",
        description: "Something went wrong. Please try again.",
        variant: "destructive",
      });
    } finally {
      setIsLoading(false);
    }
  };

  const getMoodEmoji = (score: number) => {
    if (score >= 80) return "😊";
    if (score >= 60) return "🙂";
    if (score >= 40) return "😐";
    return "😔";
  };

  const getMoodColor = (score: number) => {
    if (score >= 80) return "text-secondary";
    if (score >= 60) return "text-primary";
    if (score >= 40) return "text-accent";
    return "text-muted-foreground";
  };

  return (
    <div className="max-w-3xl mx-auto space-y-6">
      {/* Input Card */}
      <Card className="shadow-lg border-2 hover:shadow-xl transition-all">
        <CardHeader>
          <CardTitle className="flex items-center gap-2">
            <Heart className="w-5 h-5 text-primary" fill="currentColor" />
            Tell TraceMate What You Lost
          </CardTitle>
          <CardDescription>
            Describe your item in natural language - the more details, the better!
          </CardDescription>
        </CardHeader>
        <CardContent>
          <form onSubmit={handleSubmit} className="space-y-4">
            <Textarea
              placeholder="Example: I lost my blue water bottle near the college library around 3 PM today..."
              value={description}
              onChange={(e) => setDescription(e.target.value)}
              rows={4}
              disabled={isLoading}
              className="resize-none transition-all focus:ring-2 focus:ring-primary/50"
            />
            <Button
              type="submit"
              className="w-full bg-gradient-to-r from-primary to-accent hover:opacity-90 transition-all transform hover:scale-[1.02] shadow-md"
              disabled={isLoading || !description.trim()}
            >
              {isLoading ? (
                <>
                  <Loader2 className="w-4 h-4 mr-2 animate-spin" />
                  TraceMate is thinking...
                </>
              ) : (
                <>
                  <Send className="w-4 h-4 mr-2" />
                  Find My Item
                </>
              )}
            </Button>
          </form>
        </CardContent>
      </Card>

      {/* Result Card */}
      {result && (
        <Card className="shadow-xl border-2 bg-gradient-to-br from-card to-muted/20 animate-in slide-in-from-bottom duration-500">
          <CardHeader>
            <div className="flex items-center justify-between">
              <CardTitle className="flex items-center gap-2">
                <Sparkles className="w-5 h-5 text-accent" />
                TraceMate's Analysis
              </CardTitle>
              <div className="flex items-center gap-2">
                <span className="text-sm font-medium text-muted-foreground">Mood:</span>
                <span className={`text-2xl ${getMoodColor(result.mood_score)}`}>
                  {getMoodEmoji(result.mood_score)}
                </span>
              </div>
            </div>
          </CardHeader>
          <CardContent className="space-y-6">
            {/* Classification */}
            <div className="space-y-2">
              <div className="flex items-center gap-2 text-sm font-medium text-muted-foreground">
                <Sparkles className="w-4 h-4" />
                Item Type
              </div>
              <p className="text-lg font-semibold text-primary">
                {result.classification}
              </p>
            </div>

            {/* Location */}
            <div className="space-y-2">
              <div className="flex items-center gap-2 text-sm font-medium text-muted-foreground">
                <MapPin className="w-4 h-4" />
                Predicted Location
              </div>
              <p className="text-lg font-semibold text-foreground">
                {result.predicted_location}
              </p>
            </div>

            {/* Recovery Time */}
            <div className="space-y-2">
              <div className="flex items-center gap-2 text-sm font-medium text-muted-foreground">
                <Clock className="w-4 h-4" />
                Estimated Recovery Time
              </div>
              <p className="text-lg font-semibold text-accent">
                {result.estimated_recovery_time}
              </p>
            </div>

            {/* Mood Meter */}
            <div className="space-y-3">
              <div className="flex items-center justify-between text-sm">
                <span className="font-medium text-muted-foreground flex items-center gap-2">
                  <Smile className="w-4 h-4" />
                  TraceMate Mood Meter
                </span>
                <span className="font-bold text-primary">{result.mood_score}%</span>
              </div>
              <Progress 
                value={result.mood_score} 
                className="h-3"
              />
            </div>

            {/* Encouragement */}
            <div className="p-4 rounded-lg bg-primary/5 border border-primary/20">
              <p className="text-foreground leading-relaxed">
                💙 {result.encouragement}
              </p>
            </div>
          </CardContent>
        </Card>
      )}

      {/* Welcome Message */}
      {!result && !isLoading && (
        <Card className="border-dashed border-2 bg-muted/30">
          <CardContent className="py-12 text-center space-y-2">
            <Heart className="w-12 h-12 mx-auto text-primary/40" />
            <p className="text-muted-foreground">
              TraceMate is ready to help you find your lost items
            </p>
            <p className="text-sm text-muted-foreground">
              Just describe what you lost above, and I'll do my best to help! 💙
            </p>
          </CardContent>
        </Card>
      )}
    </div>
  );
};

export default ChatInterface;
