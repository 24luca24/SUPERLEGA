alter table public.gallery_images
  add column description text,
  add column uploader_user_id uuid references public.users(id);
alter table public.gallery_images add constraint gallery_title_length
  check (title is null or char_length(title) <= 100);
alter table public.gallery_images add constraint gallery_description_length
  check (description is null or char_length(description) <= 1000);
create index gallery_images_created_idx on public.gallery_images(created_at desc,id);
-- Access is mediated by authenticated server routes using the custom roster.
revoke all on public.gallery_images from anon,authenticated;
