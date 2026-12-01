-- Gotova WhatsApp poruka i pozdrav (vokativ) za svaki kontakt. Tekstovi su samo u bazi, ne u kodu.
alter table prodaja.contacts add column if not exists message text not null default '';
alter table prodaja.contacts add column if not exists greet text not null default '';
