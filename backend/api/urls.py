from django.urls import path
from .views import (
    signup,
    MyTokenObtainPairView,
    UserProfileView,
    analyze,
    analyze_url,
    get_simulations,
    get_simulation_detail,
    dashboard_stats
)

urlpatterns = [
    path("signup/", signup, name="signup"),
    path("login/", MyTokenObtainPairView.as_view(), name="login"),
    path("user/profile/", UserProfileView.as_view(), name="user-profile"),

    path("analyze/", analyze, name="analyze"),
    path("analyze-url/", analyze_url, name="analyze-url"),

    path("simulations/", get_simulations, name="simulations-list"),
    path("simulations/<int:pk>/", get_simulation_detail, name="simulation-detail"),

    path("stats/", dashboard_stats, name="dashboard-stats"),
]
