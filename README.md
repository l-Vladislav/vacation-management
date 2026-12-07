# Vacation Management App

A web app to manage vacation requests. Requesters submit requests and follow their status.
Validators approve or reject them. Both roles see a team vacation calendar.

## How AI was used

The project was built with Claude Code. Its rules live in `CLAUDE.md` (root and per folder), and `.claude/`
holds the hooks (format and lint each edited file, run tests and type checks before a turn ends)
and the reviewer agent that runs before each commit.
