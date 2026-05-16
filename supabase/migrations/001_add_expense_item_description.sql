-- Add item_description column to expenses table
alter table expenses add column if not exists item_description text;
