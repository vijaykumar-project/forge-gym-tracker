# Forge daily workout update

- Automatically loads the routine based on the selected date.
- Monday: Chest + Triceps; Tuesday: Back + Biceps; Wednesday: Legs; Thursday: Chest + Shoulders; Friday: Back + Biceps (Variation); Saturday: Abs + Core; Sunday: Rest Day.
- Each exercise starts with three editable sets. Weight, reps (or seconds for timed holds), and Easy / Medium / Hard effort can be recorded for every set.
- Saved set details are stored inside the existing `workout_sessions.payload` JSON field. No Supabase schema change is required for this workout feature.
- The routine can be changed from the Routine dropdown, and exercises/sets can be added or removed.

The update does not change Supabase credentials, authentication, RLS policies, or database permissions.
