from django.contrib.auth.models import AbstractUser
from django.db import models
from django.conf import settings

class CustomUser(AbstractUser):
    email = models.EmailField(unique=True)
    first_name = models.CharField(max_length=100, blank=True, null=True)
    last_name = models.CharField(max_length=100, blank=True, null=True)
    phone = models.CharField(max_length=20, blank=True, null=True)
    avatar = models.ImageField(upload_to='avatars/', blank=True, null=True)

    def __str__(self):
        return self.username

class Simulation(models.Model):
    user = models.ForeignKey(
        settings.AUTH_USER_MODEL,
        on_delete=models.CASCADE,
        related_name='simulations',
        null=True,
        blank=True
    )
    file_name = models.CharField(max_length=255)
    file_type = models.CharField(max_length=50) # 'image' or 'document'
    file_url = models.CharField(max_length=500) # URL to access the file

    # Store the core metrics for quick access
    risk_score = models.FloatField(default=0.0)
    risk_level = models.CharField(max_length=20, default='LOW')

    # Store the full JSON output from the AI pipeline
    analysis_data = models.JSONField()

    created_at = models.DateTimeField(auto_now_add=True)

    class Meta:
        ordering = ['-created_at']

    def __str__(self):
        return f"{self.file_name} - {self.risk_level} ({self.created_at})"
