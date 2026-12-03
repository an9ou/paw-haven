-- D1 triggers, applied by tools/cf_api_deploy.sh AFTER schema.sql and its added columns (a trigger that names a column the table does not
-- have yet would make every delete on that table fail), and by cloudflare/d1_node.js in the tests. Each statement is sent on its own
-- (split on the "-- statement" lines), so a trigger body's semicolons never meet a statement splitter. Safe to repeat: drop, then create.
--
-- Refund protection (owner, 14 Nov 2026; V224.md 4.4). Accounts are deleted by hand in D1 (there is no delete route; tidy() also removes guests
-- that no device is logged in to any more), so this trigger is
-- "the moment": a deleted account that the auto rule pauses right then (2 full refunds or 1 dispute, the Worker's SHOP_PAUSE_REFUNDS and
-- SHOP_PAUSE_DISPUTES; no 'allow' for its user id, email or hash) leaves one shop_flags row: 'h:' + its users.shop_hash, mode 'block'.
-- Nothing else is kept: no plain email, no user id. Guests (no email, no shop_hash) keep nothing. Its purchases go with users_data_gone (below).
-- statement
drop trigger if exists users_shop_keep;
-- statement
create trigger users_shop_keep before delete on users for each row
when old.shop_hash is not null
  and ((select count(refunded_at) from purchases where user_id = old.id) >= 2 or (select count(disputed_at) from purchases where user_id = old.id) >= 1)
  and not exists (select 1 from shop_flags where mode = 'allow' and key in ('u:' || old.id, 'e:' || old.email, 'h:' || old.shop_hash))
begin
  insert or ignore into shop_flags (key, mode, note, created_at)
    values ('h:' || old.shop_hash, 'block', 'auto: deleted while paused', cast((julianday('now') - 2440587.5) * 86400000 as integer));
end;
--
-- v2.32 letters (V232_letters.md 4): a deleted account's letters row goes in the same moment, so no letter can follow a deleted account.
-- statement
drop trigger if exists users_letters_gone;
-- statement
create trigger users_letters_gone after delete on users for each row
begin
  delete from letters where user_id = old.id;
end;
--
-- Account deletion (2 Dec 2026, V224.md 4.5): every row keyed to the account goes with it, in the same moment. The before-delete trigger
-- users_shop_keep has already read the purchases. Kept: shop_flags (the owner's flags and the one-way h: block), shop_review (paid sessions the
-- owner settles by hand), reset_codes (keyed by a hash of the email, gone 30 minutes after they were made) and rate (counters, gone with their
-- window). tidy() sweeps the same tables for rows left by accounts deleted before this trigger existed.
-- statement
drop trigger if exists users_data_gone;
-- statement
create trigger users_data_gone after delete on users for each row
begin
  delete from saves where user_id = old.id;
  delete from save_backups where user_id = old.id;
  delete from sessions where user_id = old.id;
  delete from resets where user_id = old.id;
  delete from paws where from_id = old.id;
  delete from paws where card_id in (select id from cards where user_id = old.id);
  delete from cards where user_id = old.id;
  delete from friend_ids where user_id = old.id;
  delete from friends where user_id in (select friend_id from friends where user_id = old.id) and friend_id = old.id;
  delete from friends where user_id = old.id;
  delete from friend_blocks where user_id = old.id or blocked_id = old.id;
  delete from yards where user_id = old.id;
  delete from friend_events where from_id = old.id;
  delete from friend_events where to_id = old.id;
  delete from friend_acts where from_id = old.id;
  delete from friend_acts where to_id = old.id;
  delete from purchases where user_id = old.id;
  delete from shop_holds where user_id = old.id;
  delete from promo_redemptions where user_id = old.id;
  delete from invites where new_id = old.id or inviter_id = old.id;
  delete from town_goal_users where user_id = old.id;
end;
