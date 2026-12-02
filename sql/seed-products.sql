-- =====================================================================
-- OPTIONAL: Starter products (your original 14 YarnBuddy products)
-- Run this ONCE, after supabase-setup.sql, if you want the existing catalogue
-- to appear in the database. The photos are the files in images/products/.
-- Your client can edit or delete any of them from the admin dashboard.
-- =====================================================================
insert into public.products
  (name, category, price, description, availability, image_url, image_position, created_at)
values
  ('Sunset Mini Bag', 'Crochet Bags', 899, 'Handmade granny-square crochet shoulder bag in sunset shades of orange, pink and peach.', 'Made to Order', 'images/products/yb-001.webp', 'center', now() - interval '0 minutes'),
  ('Daisy Tote', 'Crochet Bags', 1450, 'Handmade cream crochet tote with daisy granny-square motifs and sturdy handles.', 'Available', 'images/products/yb-002.webp', 'center', now() - interval '1 minutes'),
  ('Bear Hug Teddy', 'Crochet Toys', 650, 'Soft, fluffy chocolate-brown crochet teddy bear.', 'Available', 'images/products/yb-003.webp', 'center', now() - interval '2 minutes'),
  ('Bunny Pal', 'Crochet Toys', 550, 'Handmade crochet bunnies: a grey bunny on a wooden ring and a white bunny with pink feet.', 'Made to Order', 'images/products/yb-004.webp', 'center', now() - interval '3 minutes'),
  ('Leaf Bookmark Set', 'Crochet Bookmarks', 199, 'Handmade crochet bookmark with a sunflower and a leafy green stem.', 'Available', 'images/products/yb-005.webp', 'center 72%', now() - interval '4 minutes'),
  ('Rainbow Tassel Mark', 'Crochet Bookmarks', 129, 'Handmade rainbow-striped crochet bookmark with two little stars and a fringe tassel.', 'Available', 'images/products/yb-006.webp', 'center 30%', now() - interval '5 minutes'),
  ('Sunflower Bouquet', 'Crochet Bouquets', 799, 'Handmade crochet bouquet of sunflowers and white daisies, wrapped in paper.', 'Made to Order', 'images/products/yb-007.webp', 'center 30%', now() - interval '6 minutes'),
  ('Tulip Trio', 'Crochet Bouquets', 349, 'Three handmade crochet tulips in pink, lilac and baby blue, in a crochet pot.', 'Available', 'images/products/yb-008.webp', 'center 55%', now() - interval '7 minutes'),
  ('Beginner Bunny Kit', 'Crochet Kits', 749, 'Crochet kit to make a bunny in a green frog outfit, with yarn, a crochet hook, safety eyes and stitch markers.', 'Available', 'images/products/yb-009.webp', 'center', now() - interval '8 minutes'),
  ('Granny Square Kit', 'Crochet Kits', 599, 'Granny-square crochet kit with yarn, crochet hooks, stitch markers and a booklet, to make a daisy-square blanket.', 'Available', 'images/products/yb-010.webp', 'center', now() - interval '9 minutes'),
  ('Newborn Booties', 'Baby Shoes', 399, 'Soft handmade crochet booties for newborns, in pastel blue, pink, yellow, lilac and beige.', 'Available', 'images/products/yb-011.webp', 'center', now() - interval '10 minutes'),
  ('Mary Jane Booties', 'Baby Shoes', 449, 'Handmade red crochet Mary Jane baby shoes with a bow and a pearl button.', 'Made to Order', 'images/products/yb-012.webp', 'center', now() - interval '11 minutes'),
  ('Cloud Scrunchie', 'Crochet Accessories', 149, 'Handmade fluffy white crochet scrunchie, soft and stretchy.', 'Available', 'images/products/yb-013.webp', 'center 60%', now() - interval '12 minutes'),
  ('Mushroom Keychain', 'Crochet Accessories', 249, 'Handmade crochet mushrooms with polka-dot caps, in red and green, on hanging cords.', 'Available', 'images/products/yb-014.webp', 'center 70%', now() - interval '13 minutes');
