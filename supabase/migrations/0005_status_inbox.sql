alter table items
  alter column status set default 'inbox';

alter table items
  drop constraint if exists items_status_check;

alter table items
  add constraint items_status_check
  check (status in ('inbox', 'pending', 'organized', 'discarded', 'unorganized'));

update items
set status = 'inbox'
where status = 'unorganized';

alter table items
  drop constraint if exists items_status_check;

alter table items
  add constraint items_status_check
  check (status in ('inbox', 'pending', 'organized', 'discarded'));
