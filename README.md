# All work: the Playhead

A redesign of a studio's "All work" screen, so someone opening it at 10 am can see what to do first.

**Live:** https://frontend-assignment-neon-eight.vercel.app/

## The 3 questions

1. **What is late, and who has it?** A red number at the top, red blocks left of today's line on the timeline, and a late count beside each person.
2. **What is stuck?** Blocked or waiting in client review: the second number, and striped blocks on the timeline.
3. **What is due by the next working day?** The third number. "Today" in the data is Friday 20 November, so this runs to Monday and leaves out jobs already counted as stuck.

## What I removed, grouped and moved, and why

**Removed from view** (nothing is deleted)
- The 9-column table is folded under "See all jobs". With every row looking the same, late work got lost.
- Done jobs are left off the timeline and "Do these first", because they need no action.

**Grouped**
- Blocked and client review count together as "stuck": both need someone to chase.
- The timeline groups jobs by person, with the most late work on top.

**Moved**
- The three answers to the top.
- Due date became a position on a timeline, with today as the playhead, like in a video editor.
- "Do these first" lists late jobs, then urgent jobs due by Monday. Late jobs are ordered by priority, then oldest first.

## Filters and states

Search, person, client, type, status and priority filter the real data, and everything on the page updates.

- Normal: `/`
- Empty: `/?state=empty`
- 5x load (250 jobs): `/?state=overloaded`. These are the real jobs copied with new IDs and shifted dates.

Works on laptop and phone, in light and dark themes. No fields were added to the data.

## Run it

`python3 -m http.server 8000`, then open http://localhost:8000. Plain HTML, CSS and JavaScript.

## How I used AI

I used Claude to implement the playhead Idea by implementing changes in styles.css and then used cursor to review the repo.