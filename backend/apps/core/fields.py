from rest_framework import serializers


class RelativeImageField(serializers.ImageField):
    """Возвращает путь без домена, чтобы ссылки работали с любого адреса."""

    def to_representation(self, value):
        return value.url if value else None
