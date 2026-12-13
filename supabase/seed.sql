-- Sample catalogue so the store isn't empty on day one. Replace via the admin panel.
insert into public.categories (slug, name, tagline, image_url, sort_order) values
 ('textiles','Textiles','Handwoven sarees, kurtas and home linen','/images/categories/textiles.jpg',1),
 ('cosmetics','Cosmetics','Makeup, skincare and fragrance','/images/categories/cosmetics.jpg',2),
 ('electronics','Electronics','Audio, wearables and everyday tech','/images/categories/electronics.jpg',3),
 ('jewellery','Jewellery','Kundan, silver and gold-plated pieces','/images/categories/jewellery.jpg',4)
on conflict (slug) do update set
  image_url = coalesce(public.categories.image_url, excluded.image_url),
  tagline = coalesce(public.categories.tagline, excluded.tagline);

with c as (select id, slug from public.categories)
insert into public.products (slug,name,brand,description,category_id,price,mrp,sku,stock,options,option_label,badge,is_featured,rating,rating_count,images,details)
select v.slug, v.name, v.brand, v.descr, c.id, v.price*100, v.mrp*100, v.sku, v.stock, v.opts, v.olabel, v.badge, v.feat, v.rating, v.rc, v.imgs, v.details::jsonb
from (values
 ('banarasi-silk-saree-zari','Banarasi Silk Saree with Zari Border','Shopex Looms','Pure silk with a woven gold zari border and a rich pallu. Comes with an unstitched blouse piece.','textiles',2499,4999,'TX-001',24,'{}'::text[],null,'Bestseller',true,4.7,182,'{"/images/products/banarasi-saree.jpg"}'::text[],'[{"label":"Fabric","value":"Silk blend"},{"label":"Length","value":"5.5 m + 0.8 m blouse"},{"label":"Care","value":"Dry clean only"}]'),
 ('chanderi-anarkali-kurta','Chanderi Cotton Anarkali Kurta','Shopex Looms','Flowing anarkali in breathable chanderi cotton with hand-finished gota detailing.','textiles',1299,2199,'TX-002',40,'{XS,S,M,L,XL,XXL}',  'Size',null,true,4.5,94,'{"/images/products/anarkali-kurta.jpg"}'::text[],'[{"label":"Fabric","value":"Chanderi cotton"},{"label":"Fit","value":"Flared"},{"label":"Care","value":"Gentle hand wash"}]'),
 ('phulkari-dupatta','Hand-embroidered Phulkari Dupatta','Punjab Craft','Vibrant phulkari embroidery on soft georgette, made by artisan collectives.','textiles',699,1199,'TX-003',30,'{}',null,null,false,4.6,51,'{"/images/products/phulkari-dupatta.jpg"}'::text[],'[{"label":"Fabric","value":"Soft georgette"},{"label":"Craft","value":"Hand-embroidered Phulkari"}]'),
 ('jaipuri-king-bedsheet','Jaipuri Block-print King Bedsheet Set','Sanganer House','Hand block-printed 100% cotton king bedsheet with two pillow covers.','textiles',1099,1899,'TX-004',18,'{}',null,null,false,4.4,136,'{"/images/products/jaipuri-bedsheet.jpg"}'::text[],'[{"label":"Material","value":"100% pure cotton"},{"label":"Includes","value":"1 King sheet + 2 pillow covers"}]'),
 ('velvet-matte-lipstick','Velvet Matte Lipstick','Shopex Beauty','Long-wear matte lipstick with vitamin E. Lightweight and transfer-resistant.','cosmetics',449,699,'CO-001',120,'{Rose Nude,Berry Wine,Brick Red,Mauve}','Shade','Bestseller',true,4.6,312,'{"/images/products/matte-lipstick.jpg"}'::text[],'[{"label":"Net quantity","value":"4.2 g"},{"label":"Finish","value":"Matte"}]'),
 ('oud-rose-edp','Oud & Rose Eau de Parfum, 50 ml','Shopex Beauty','Warm oud with Damask rose and amber. Lasts 8–10 hours.','cosmetics',1499,2499,'CO-002',35,'{}',null,null,true,4.5,82,'{"/images/products/oud-rose-perfume.jpg"}'::text[],'[{"label":"Volume","value":"50 ml"},{"label":"Notes","value":"Damask Rose, Warm Oud, Amber"}]'),
 ('vitamin-c-serum','Vitamin C Glow Serum, 30 ml','Shopex Skin','10% vitamin C with niacinamide for brighter, even-toned skin.','cosmetics',599,999,'CO-003',60,'{}',null,'New',false,4.4,221,'{"/images/products/vitamin-c-serum.jpg"}'::text[],'[{"label":"Volume","value":"30 ml"},{"label":"Actives","value":"10% Vitamin C + Niacinamide"}]'),
 ('sunset-eyeshadow-palette','Sunset Eyeshadow Palette','Shopex Beauty','Twelve warm mattes and shimmers, highly pigmented and blendable.','cosmetics',899,1499,'CO-004',4,'{}',null,null,false,4.7,140,'{"/images/products/eyeshadow-palette.jpg"}'::text[],'[{"label":"Shades","value":"12 mattes & shimmers"}]'),
 ('anc-wireless-headphones','Wireless ANC Headphones','Sonic','Active noise cancellation, 40-hour battery and fast charging.','electronics',2999,5999,'EL-001',22,'{Black,White,Rose}','Colour','Bestseller',true,4.5,438,'{"/images/products/anc-headphones.jpg"}'::text[],'[{"label":"Battery","value":"40 hours"},{"label":"Warranty","value":"1 year"}]'),
 ('amoled-smart-watch','Smart Watch with AMOLED Display','Pulse','1.43" AMOLED, SpO2 and heart-rate tracking, Bluetooth calling.','electronics',2499,4999,'EL-002',15,'{Black,Silver}','Colour',null,false,4.3,287,'{"/images/products/amoled-watch.jpg"}'::text[],'[{"label":"Display","value":"1.43\" AMOLED Always-On"},{"label":"Warranty","value":"1 year"}]'),
 ('tws-earbuds-pro','True Wireless Earbuds Pro','Sonic','ENC mics, 36-hour total playback and low-latency game mode.','electronics',1799,3499,'EL-003',50,'{}',null,'New',true,4.4,512,'{"/images/products/tws-earbuds.jpg"}'::text[],'[{"label":"Playback","value":"36 hours with case"},{"label":"Charging","value":"USB-C fast charge"}]'),
 ('portable-bt-speaker','Portable Bluetooth Speaker','Sonic','20W stereo sound, IPX7 waterproof, 12-hour battery.','electronics',1599,2999,'EL-004',3,'{}',null,'New',false,4.6,190,'{}'::text[],'[{"label":"Output","value":"20W stereo"},{"label":"Rating","value":"IPX7 waterproof"}]'),
 ('kundan-choker-set','Kundan Choker Necklace Set','Shopex Jewels','Gold-plated kundan choker with matching earrings. Nickel-free.','jewellery',1899,3999,'JW-001',12,'{}',null,'Bestseller',true,4.7,113,'{"/images/products/kundan-choker.jpg"}'::text[],'[{"label":"Plating","value":"22K gold-plated"},{"label":"Includes","value":"Necklace, earrings"}]'),
 ('pearl-jhumka-earrings','Pearl Drop Jhumka Earrings','Shopex Jewels','Lightweight jhumkas with freshwater-style pearl drops.','jewellery',599,1199,'JW-002',45,'{}',null,null,false,4.6,224,'{"/images/products/pearl-jhumka.jpg"}'::text[],'[{"label":"Finish","value":"Antique gold-tone, nickel-free"}]'),
 ('silver-solitaire-ring','925 Silver Solitaire Ring','Shopex Silver','Hallmarked sterling silver with a brilliant-cut zircon.','jewellery',1299,2499,'JW-003',20,'{6,7,8,9,10,11}','Ring size',null,false,4.5,61,'{}'::text[],'[{"label":"Metal","value":"925 Sterling Silver"}]'),
 ('temple-coin-haar','Temple Coin Long Haar','Shopex Jewels','Antique-finish temple necklace with Lakshmi coin motifs.','jewellery',2299,4499,'JW-004',8,'{}',null,'New',true,4.8,40,'{"/images/products/temple-haar.jpg"}'::text[],'[{"label":"Finish","value":"Antique 22K gold matte"}]')
) as v(slug,name,brand,descr,cat,price,mrp,sku,stock,opts,olabel,badge,feat,rating,rc,imgs,details)
join c on c.slug = v.cat
on conflict (slug) do nothing;

insert into public.inventory_movements (product_id, change, stock_after, reason, note)
select id, stock, stock, 'initial', 'Opening stock' from public.products
where not exists (select 1 from public.inventory_movements m where m.product_id = products.id);

insert into public.coupons (code, description, kind, value, max_discount, min_order) values
 ('SHOPEX10','10% off your first order','percent',10,50000,49900)
on conflict (code) do nothing;
