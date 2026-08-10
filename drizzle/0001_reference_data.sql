-- Reference data: the categories and Sydney areas the app needs in order
-- to function. A deal cannot be posted without a category, so this is part
-- of the schema rather than the optional demo seed.
--
-- ON CONFLICT DO NOTHING keeps it safe to re-run and non-destructive to any
-- edits made in production.

INSERT INTO "categories" ("slug", "name", "icon", "description", "sort_order") VALUES
  ('groceries', 'Groceries', 'ShoppingBasket', 'Supermarket specials, half-price weeks and pantry stock-ups.', 1),
  ('tech', 'Tech & Computing', 'Laptop', 'Laptops, monitors, storage, components and gadgets.', 2),
  ('mobile', 'Mobile & Plans', 'Smartphone', 'Phones, SIM plans, prepaid data and accessories.', 3),
  ('dining', 'Food & Dining', 'Utensils', 'Restaurant deals, delivery codes and cheap eats around town.', 4),
  ('coffee', 'Coffee & Drinks', 'Coffee', 'Cafés, bars, bottle shops and everything caffeinated.', 5),
  ('entertainment', 'Entertainment', 'Ticket', 'Cinema, gigs, theatre, streaming and days out.', 6),
  ('gaming', 'Gaming', 'Gamepad2', 'Consoles, games, subscriptions and peripherals.', 7),
  ('fashion', 'Fashion', 'Shirt', 'Clothing, shoes and accessories on sale.', 8),
  ('home', 'Home & Garden', 'House', 'Furniture, appliances, tools and outdoor.', 9),
  ('travel', 'Travel', 'Plane', 'Flights, hotels, and getaways out of Sydney.', 10),
  ('health', 'Health & Beauty', 'Sparkles', 'Chemist deals, skincare, supplements and gym.', 11),
  ('fitness', 'Sport & Fitness', 'Dumbbell', 'Gym memberships, activewear and equipment.', 12),
  ('auto', 'Automotive', 'Car', 'Fuel, servicing, tyres, parking and tolls.', 13),
  ('kids', 'Kids & Baby', 'Baby', 'Nappies, toys, prams and school gear.', 14),
  ('pets', 'Pets', 'PawPrint', 'Pet food, vet deals and supplies.', 15),
  ('freebies', 'Freebies', 'Tag', 'Genuinely free stuff — samples, giveaways and $0 offers.', 16)
ON CONFLICT ("slug") DO NOTHING;

--> statement-breakpoint

INSERT INTO "areas" ("slug", "name", "suburbs", "sort_order") VALUES
  ('cbd', 'Sydney CBD', 'Sydney, Haymarket, The Rocks, Barangaroo, Circular Quay, Darling Harbour', 1),
  ('inner-west', 'Inner West', 'Newtown, Marrickville, Leichhardt, Ashfield, Balmain, Dulwich Hill', 2),
  ('eastern-suburbs', 'Eastern Suburbs', 'Bondi, Randwick, Coogee, Maroubra, Double Bay, Paddington', 3),
  ('north-shore', 'North Shore', 'Chatswood, North Sydney, Lane Cove, Willoughby, Gordon, Hornsby', 4),
  ('northern-beaches', 'Northern Beaches', 'Manly, Dee Why, Brookvale, Mona Vale, Avalon, Narrabeen', 5),
  ('parramatta', 'Parramatta & Western Sydney', 'Parramatta, Auburn, Granville, Blacktown, Merrylands, Westmead', 6),
  ('hills', 'The Hills', 'Castle Hill, Baulkham Hills, Rouse Hill, Kellyville, Norwest', 7),
  ('south-west', 'South West', 'Liverpool, Bankstown, Campbelltown, Fairfield, Cabramatta, Narellan', 8),
  ('sutherland-shire', 'Sutherland Shire', 'Cronulla, Miranda, Sutherland, Caringbah, Engadine, Menai', 9),
  ('st-george', 'St George', 'Hurstville, Kogarah, Rockdale, Bexley, Ramsgate, Sans Souci', 10),
  ('canterbury-bankstown', 'Canterbury-Bankstown', 'Campsie, Lakemba, Belmore, Punchbowl, Padstow, Revesby', 11),
  ('ryde-macquarie', 'Ryde & Macquarie Park', 'Ryde, Macquarie Park, Eastwood, Epping, Meadowbank, Gladesville', 12),
  ('inner-south', 'Inner South', 'Surry Hills, Redfern, Alexandria, Zetland, Waterloo, Mascot', 13),
  ('penrith', 'Penrith & Blue Mountains', 'Penrith, St Marys, Springwood, Katoomba, Emu Plains, Glenbrook', 14)
ON CONFLICT ("slug") DO NOTHING;
