-- Slika kontakta (JPEG 256 × 256) i, za slobodno licencirane fotografije, autor i licenca.
alter table prodaja.contacts add column if not exists photo bytea;
alter table prodaja.contacts add column if not exists photo_v int not null default 0;
alter table prodaja.contacts add column if not exists photo_credit text not null default '';
