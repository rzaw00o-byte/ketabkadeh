from django.urls import path

from . import views

urlpatterns = [
    path("payments/initiate/", views.InitiateView.as_view()),
    path("payments/verify/", views.VerifyView.as_view()),
    path("sandbox/pay/<str:authority>/", views.SandboxView.as_view()),
    path("downloads/<str:token>/", views.DownloadView.as_view()),
]
