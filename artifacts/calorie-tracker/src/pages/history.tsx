import { format, parseISO, subDays } from "date-fns";
import { Activity, Loader2 } from "lucide-react";
import { useGetHistory, getGetHistoryQueryKey } from "@workspace/api-client-react";
import { Card, CardContent, CardHeader, CardTitle, CardDescription } from "@/components/ui/card";
import { Skeleton } from "@/components/ui/skeleton";
import { ResponsiveContainer, BarChart, Bar, XAxis, YAxis, Tooltip, ReferenceLine, Cell } from "recharts";

export default function History() {
  const { data: history, isLoading } = useGetHistory(
    { days: 7 },
    { query: { queryKey: getGetHistoryQueryKey({ days: 7 }) } }
  );

  const chartData = history ? [...history].reverse().map(day => ({
    name: format(parseISO(day.date), "EEE"),
    date: day.date,
    calories: day.totalCalories,
    goal: day.goal,
    isOver: day.totalCalories > day.goal,
    fullDate: format(parseISO(day.date), "MMM d, yyyy")
  })) : [];

  return (
    <div className="space-y-8 animate-in fade-in slide-in-from-bottom-4 duration-500">
      <header>
        <h1 className="text-3xl font-bold tracking-tight">History</h1>
        <p className="text-muted-foreground">Your progress over the last 7 days</p>
      </header>

      <Card className="border-none shadow-md bg-card">
        <CardHeader className="pb-2">
          <CardTitle className="text-lg">Calorie Trend</CardTitle>
          <CardDescription>Daily intake vs goal</CardDescription>
        </CardHeader>
        <CardContent>
          {isLoading ? (
            <div className="h-[250px] w-full flex items-center justify-center">
              <Loader2 className="w-8 h-8 animate-spin text-muted-foreground" />
            </div>
          ) : (
            <div className="h-[250px] w-full mt-4">
              <ResponsiveContainer width="100%" height="100%">
                <BarChart data={chartData} margin={{ top: 10, right: 10, left: -20, bottom: 0 }}>
                  <XAxis 
                    dataKey="name" 
                    axisLine={false} 
                    tickLine={false} 
                    tick={{ fill: 'hsl(var(--muted-foreground))', fontSize: 12 }} 
                    dy={10}
                  />
                  <YAxis 
                    axisLine={false} 
                    tickLine={false} 
                    tick={{ fill: 'hsl(var(--muted-foreground))', fontSize: 12 }} 
                  />
                  <Tooltip 
                    cursor={{ fill: 'hsl(var(--muted)/0.5)' }}
                    content={({ active, payload }) => {
                      if (active && payload && payload.length) {
                        const data = payload[0].payload;
                        return (
                          <div className="bg-popover text-popover-foreground border border-border shadow-md rounded-lg p-3">
                            <p className="font-semibold mb-1">{data.fullDate}</p>
                            <div className="flex justify-between gap-4 text-sm">
                              <span className="text-muted-foreground">Consumed:</span>
                              <span className="font-bold">{data.calories} kcal</span>
                            </div>
                            <div className="flex justify-between gap-4 text-sm">
                              <span className="text-muted-foreground">Goal:</span>
                              <span>{data.goal} kcal</span>
                            </div>
                          </div>
                        );
                      }
                      return null;
                    }}
                  />
                  {chartData.length > 0 && (
                    <ReferenceLine y={chartData[0].goal} stroke="hsl(var(--muted-foreground))" strokeDasharray="3 3" />
                  )}
                  <Bar dataKey="calories" radius={[4, 4, 0, 0]} maxBarSize={40}>
                    {chartData.map((entry, index) => (
                      <Cell 
                        key={`cell-${index}`} 
                        fill={entry.isOver ? 'hsl(var(--destructive))' : 'hsl(var(--primary))'} 
                        className="transition-all duration-300 hover:opacity-80"
                      />
                    ))}
                  </Bar>
                </BarChart>
              </ResponsiveContainer>
            </div>
          )}
        </CardContent>
      </Card>

      <div>
        <h2 className="text-xl font-bold mb-4 flex items-center gap-2">
          <Activity className="w-5 h-5 text-primary" />
          Daily Logs
        </h2>

        {isLoading ? (
          <div className="space-y-3">
            {[1, 2, 3, 4].map(i => <Skeleton key={i} className="w-full h-16 rounded-xl" />)}
          </div>
        ) : (
          <div className="space-y-3">
            {history?.map((day) => {
              const isOver = day.totalCalories > day.goal;
              const dateObj = parseISO(day.date);
              const isToday = format(new Date(), "yyyy-MM-dd") === day.date;
              
              return (
                <div 
                  key={day.date}
                  className="flex items-center justify-between p-4 rounded-xl bg-card border border-border/50 shadow-sm"
                >
                  <div>
                    <h3 className="font-semibold">{isToday ? "Today" : format(dateObj, "EEEE")}</h3>
                    <p className="text-sm text-muted-foreground">{format(dateObj, "MMM d, yyyy")} • {day.entryCount} meals</p>
                  </div>
                  
                  <div className="text-right">
                    <div className="flex items-baseline gap-1 justify-end">
                      <span className={`text-lg font-bold ${isOver ? 'text-destructive' : 'text-primary'}`}>
                        {day.totalCalories}
                      </span>
                      <span className="text-sm text-muted-foreground">/ {day.goal}</span>
                    </div>
                    <p className="text-xs text-muted-foreground">
                      {isOver ? (
                        <span className="text-destructive">+{day.totalCalories - day.goal} over</span>
                      ) : (
                        <span className="text-primary">{day.goal - day.totalCalories} left</span>
                      )}
                    </p>
                  </div>
                </div>
              );
            })}
          </div>
        )}
      </div>
    </div>
  );
}
