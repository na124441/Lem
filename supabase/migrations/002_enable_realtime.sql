-- Enable Supabase Realtime Postgres CDC for all LEM tables
-- Run after 001_initial_schema.sql

ALTER PUBLICATION supabase_realtime ADD TABLE
  public.businesses,
  public.contacts,
  public.surveys,
  public.problems,
  public.problem_financials,
  public.opportunities,
  public.followups;
