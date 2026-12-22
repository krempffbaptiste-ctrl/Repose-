-- Everything attached to a demo establishment is demo data: it must never count as revenue or as real activity.
create or replace function app.connect_inherit_demo() returns trigger language plpgsql security definer set search_path = public, app as $$
begin
  if exists (select 1 from connect_customers c where c.id = new.customer_id and c.is_demo) then new.is_demo := true; end if;
  return new;
end $$;
create trigger connect_quotes_demo before insert or update of customer_id on connect_quotes for each row execute function app.connect_inherit_demo();
create trigger connect_orders_demo before insert on connect_orders for each row execute function app.connect_inherit_demo();
create trigger connect_contracts_demo before insert on connect_contracts for each row execute function app.connect_inherit_demo();
create trigger connect_units_demo before insert on connect_units for each row execute function app.connect_inherit_demo();
create trigger connect_service_demo before insert on connect_service_requests for each row execute function app.connect_inherit_demo();
