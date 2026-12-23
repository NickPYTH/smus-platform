from rest_framework.permissions import BasePermission


class IsOrganizer(BasePermission):
    message = "Раздел доступен только организаторам СМУС."

    def has_permission(self, request, view):
        return bool(request.user.is_authenticated and request.user.is_organizer)
