import { format } from "date-fns";
import { Link } from "wouter";
import { Plus, Trash2, Flame, Loader2 } from "lucide-react";
import {
  useGetDailySummary,
  getGetDailySummaryQueryKey,
  useListEntries,
  getListEntriesQueryKey,
  useDeleteEntry,
  useGetGoal,
  getGetGoalQueryKey,
} from "@workspace/api-client-react";
import { useQueryClient } from "@tanstack/react-query";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Progress } from "@/components/ui/progress";
import { useToast } from "@/hooks/use-toast";
import { Skeleton } from "@/components/ui/skeleton";

export default function Home() {
  const today = format(new Date(), "yyyy-MM-dd");
  const queryClient = useQueryClient();
  const { toast } = useToast();

  const { data: summary, isLoading: isLoadingSummary } = useGetDailySummary(
    { date: today },
    { query: { enabled: true, queryKey: getGetDailySummaryQueryKey({ date: today }) } }
  );

  const { data: entries, isLoading: isLoadingEntries } = useListEntries(
    { date: today },
    { query: { enabled: true, queryKey: getListEntriesQueryKey({ date: today }) } }
  );

  const { data: goal } = useGetGoal({
    query: { queryKey: getGetGoalQueryKey() }
  });

  const deleteEntryMutation = useDeleteEntry();

  const handleDelete = (id: number) => {
    deleteEntryMutation.mutate(
      { id },
      {
        onSuccess: () => {
          queryClient.invalidateQueries({ queryKey: getGetDailySummaryQueryKey({ date: today }) });
          queryClient.invalidateQueries({ queryKey: getListEntriesQueryKey({ date: today }) });
          toast({ title: "Entry deleted" });
        },
        onError: () => {
          toast({ title: "Failed to delete entry", variant: "destructive" });
        },
      }
    );
  };

  const currentGoal = goal?.dailyCalories || 2000;
  const consumed = summary?.totalCalories || 0;
  const remaining = currentGoal - consumed;
  const percentage = Math.min((consumed / currentGoal) * 100, 100);
  const isOver = consumed > currentGoal;

  return (
    <div className="space-y-8 animate-in fade-in slide-in-from-bottom-4 duration-500">
      <header className="flex items-center justify-between">
        <div>
          <h1 className="text-3xl font-bold tracking-tight">Today</h1>
          <p className="text-muted-foreground">{format(new Date(), "EEEE, MMMM do")}</p>
        </div>
        <Link href="/add">
          <Button size="icon" className="rounded-full shadow-md hover:shadow-lg transition-all">
            <Plus className="w-5 h-5" />
          </Button>
        </Link>
      </header>

      {/* Main Progress Card */}
      <Card className="border-none shadow-md overflow-hidden bg-gradient-to-br from-card to-secondary/20">
        <CardContent className="p-8">
          <div className="flex flex-col items-center text-center space-y-6">
            <div className="relative w-48 h-48 flex items-center justify-center">
              <svg className="w-full h-full transform -rotate-90" viewBox="0 0 100 100">
                <circle
                  cx="50"
                  cy="50"
                  r="45"
                  fill="transparent"
                  stroke="currentColor"
                  strokeWidth="8"
                  className="text-muted/50"
                />
                <circle
                  cx="50"
                  cy="50"
                  r="45"
                  fill="transparent"
                  stroke="currentColor"
                  strokeWidth="8"
                  strokeDasharray="282.7"
                  strokeDashoffset={282.7 - (282.7 * percentage) / 100}
                  className={`transition-all duration-1000 ease-out ${
                    isOver ? "text-destructive" : "text-primary"
                  }`}
                  strokeLinecap="round"
                />
              </svg>
              <div className="absolute inset-0 flex flex-col items-center justify-center">
                {isLoadingSummary ? (
                  <Skeleton className="w-20 h-10 mb-2" />
                ) : (
                  <>
                    <span className="text-5xl font-bold tracking-tighter text-foreground">
                      {Math.abs(remaining)}
                    </span>
                    <span className="text-sm font-medium text-muted-foreground uppercase tracking-wider mt-1">
                      {isOver ? "Over Goal" : "Remaining"}
                    </span>
                  </>
                )}
              </div>
            </div>

            <div className="grid grid-cols-3 w-full gap-4 pt-6 border-t border-border/50">
              <div className="text-center">
                <div className="text-2xl font-bold">{currentGoal}</div>
                <div className="text-xs text-muted-foreground font-medium uppercase">Goal</div>
              </div>
              <div className="text-center">
                <div className="text-2xl font-bold text-primary">{consumed}</div>
                <div className="text-xs text-muted-foreground font-medium uppercase">Consumed</div>
              </div>
              <div className="text-center">
                <div className="text-2xl font-bold text-accent">{entries?.length || 0}</div>
                <div className="text-xs text-muted-foreground font-medium uppercase">Meals</div>
              </div>
            </div>
          </div>
        </CardContent>
      </Card>

      {/* Breakdown */}
      <div className="grid grid-cols-2 gap-4">
        {["breakfast", "lunch", "dinner", "snack"].map((meal) => {
          const calories = summary?.breakdownByMeal[meal as keyof typeof summary.breakdownByMeal] || 0;
          return (
            <Card key={meal} className="border-none shadow-sm bg-card/50">
              <CardContent className="p-4 flex flex-col justify-between">
                <div className="text-sm font-medium text-muted-foreground capitalize mb-2">{meal}</div>
                <div className="flex items-end justify-between">
                  <span className="text-xl font-semibold">{calories} <span className="text-sm font-normal text-muted-foreground">kcal</span></span>
                </div>
              </CardContent>
            </Card>
          );
        })}
      </div>

      {/* Entries List */}
      <div>
        <h2 className="text-xl font-bold mb-4 flex items-center gap-2">
          <Flame className="w-5 h-5 text-accent" />
          Today's Logs
        </h2>
        
        {isLoadingEntries ? (
          <div className="space-y-3">
            {[1, 2, 3].map((i) => (
              <Skeleton key={i} className="w-full h-20 rounded-xl" />
            ))}
          </div>
        ) : entries && entries.length > 0 ? (
          <div className="space-y-3">
            {entries.map((entry) => (
              <div
                key={entry.id}
                className="flex items-center justify-between p-4 rounded-xl bg-card shadow-sm border border-border/50 hover:border-primary/20 transition-colors group"
              >
                <div className="flex items-center gap-4">
                  {entry.imageUrl ? (
                    <img
                      src={entry.imageUrl}
                      alt={entry.name}
                      className="w-12 h-12 rounded-lg object-cover bg-muted"
                    />
                  ) : (
                    <div className="w-12 h-12 rounded-lg bg-primary/10 flex items-center justify-center text-primary font-medium capitalize">
                      {entry.mealType[0]}
                    </div>
                  )}
                  <div>
                    <h3 className="font-semibold text-base">{entry.name}</h3>
                    <p className="text-sm text-muted-foreground capitalize">{entry.mealType}</p>
                  </div>
                </div>
                <div className="flex items-center gap-4">
                  <div className="text-right">
                    <span className="font-bold text-lg">{entry.calories}</span>
                    <span className="text-xs text-muted-foreground ml-1">kcal</span>
                  </div>
                  <Button
                    variant="ghost"
                    size="icon"
                    className="text-muted-foreground hover:text-destructive opacity-0 group-hover:opacity-100 transition-opacity"
                    onClick={() => handleDelete(entry.id)}
                    disabled={deleteEntryMutation.isPending}
                  >
                    {deleteEntryMutation.isPending ? (
                      <Loader2 className="w-4 h-4 animate-spin" />
                    ) : (
                      <Trash2 className="w-4 h-4" />
                    )}
                  </Button>
                </div>
              </div>
            ))}
          </div>
        ) : (
          <Card className="border-dashed bg-transparent">
            <CardContent className="p-8 text-center flex flex-col items-center justify-center">
              <div className="w-16 h-16 rounded-full bg-muted flex items-center justify-center mb-4">
                <Flame className="w-8 h-8 text-muted-foreground/50" />
              </div>
              <p className="text-lg font-medium mb-1">No meals logged yet</p>
              <p className="text-muted-foreground text-sm mb-4">Start tracking your healthy choices today!</p>
              <Link href="/add">
                <Button>Log a Meal</Button>
              </Link>
            </CardContent>
          </Card>
        )}
      </div>
    </div>
  );
}
