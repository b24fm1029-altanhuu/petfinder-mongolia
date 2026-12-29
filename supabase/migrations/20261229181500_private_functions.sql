-- Туслах функцуудыг anon аль хэдийн дуудаж чадахгүй (private схемийн эрхгүй). Функц тус бүр дээр нь бас хаана.
revoke execute on all functions in schema private from public, anon;
grant execute on function private.in_conversation, private.blocked_between, private.can_send, private.owns_report, private.takes_part, private.can_sight to authenticated;
