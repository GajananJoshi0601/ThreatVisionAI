from rest_framework.decorators import api_view, permission_classes
from rest_framework.response import Response
from rest_framework import status, serializers
from django.views.decorators.csrf import csrf_exempt
from django.contrib.auth import get_user_model
from rest_framework.views import APIView
from rest_framework.permissions import IsAuthenticated, AllowAny
from .serializers import UserProfileSerializer, UserSignupSerializer, SimulationSerializer
from .models import Simulation
from django.db.models import Avg, Sum

from rest_framework_simplejwt.views import TokenObtainPairView
from rest_framework_simplejwt.serializers import TokenObtainPairSerializer

import os
import time
import logging
from django.conf import settings
from django.core.files.storage import default_storage

# ==================================================
# 🔥 AI / ML ENGINES (PURE PYTHON)
# ==================================================
from consequence_graph import build_consequence_graph
from metadata_exposure import calculate_metadata_exposure
from explainability.feature_builder import build_features
from explainability.risk_score_model import compute_risk_score
from explainability.shap_explainer import explain_risk
from link_utils import analyze_link

User = get_user_model()
logger = logging.getLogger(__name__)

# ----------------- Signup -----------------
@api_view(["POST"])
@permission_classes([AllowAny])
@csrf_exempt
def signup(request):
    serializer = UserSignupSerializer(data=request.data)
    if serializer.is_valid():
        serializer.save()
        return Response(
            {"message": "User created successfully"},
            status=status.HTTP_201_CREATED
        )
    return Response(serializer.errors, status=status.HTTP_400_BAD_REQUEST)

# ----------------- Login -----------------
class MyTokenObtainPairSerializer(TokenObtainPairSerializer):
    def validate(self, attrs):
        username = attrs.get("username")
        password = attrs.get("password")
        if not username or not password:
            raise serializers.ValidationError("Username and password are required")
        from django.contrib.auth import authenticate
        user = authenticate(username=username, password=password)
        if not user:
            raise serializers.ValidationError("Invalid username or password")
        attrs["username"] = user.username
        return super().validate(attrs)

class MyTokenObtainPairView(TokenObtainPairView):
    serializer_class = MyTokenObtainPairSerializer

# ----------------- User Profile -----------------
class UserProfileView(APIView):
    permission_classes = [IsAuthenticated]
    def get(self, request):
        serializer = UserProfileSerializer(request.user, context={"request": request})
        return Response(serializer.data)
    def put(self, request):
        data = request.data.copy()
        if "avatar" in request.FILES:
            data["avatar"] = request.FILES["avatar"]
        serializer = UserProfileSerializer(request.user, data=data, partial=True, context={"request": request})
        if serializer.is_valid():
            serializer.save()
            return Response(serializer.data)
        return Response(serializer.errors, status=status.HTTP_400_BAD_REQUEST)

# ==================================================
# 🔥 LINK ANALYSIS ENDPOINT
# ==================================================
@api_view(["POST"])
@permission_classes([AllowAny])
@csrf_exempt
def analyze_url(request):
    url = request.data.get("url")
    if not url:
        return Response({"error": "URL is required"}, status=status.HTTP_400_BAD_REQUEST)

    start_time = time.time()
    try:
        link_output = analyze_link(url)
        input_type = "url"

        # Integrate with standard post-processing
        consequence_graph = build_consequence_graph(link_output, input_type=input_type)
        metadata_exposure = calculate_metadata_exposure(link_output, input_type=input_type)

        features = build_features(link_output, input_type)
        risk_score = compute_risk_score(features)
        explainability = explain_risk(features, compute_risk_score)

        processing_time = int((time.time() - start_time) * 1000)

        analysis_result = {
            "input_type": input_type,
            "ai_output": link_output,
            "consequence_graph": consequence_graph,
            "metadata_exposure": metadata_exposure,
            "risk_score": risk_score,
            "explainability": explainability,
            "meta": {"processing_time_ms": processing_time}
        }

        simulation_id = None
        if request.user.is_authenticated:
            sim = Simulation.objects.create(
                user=request.user,
                file_name=url[:255],
                file_type=input_type,
                file_url=url,
                risk_score=float(risk_score.get("score", 0)),
                risk_level=risk_score.get("level", "LOW"),
                analysis_data=analysis_result
            )
            simulation_id = sim.id

        return Response({
            "status": "success",
            "simulation_id": simulation_id,
            **analysis_result
        }, status=status.HTTP_200_OK)
    except Exception as e:
        logger.error(f"URL Analysis Error: {e}")
        return Response({"status": "error", "message": str(e)}, status=status.HTTP_500_INTERNAL_SERVER_ERROR)

# ==================================================
# 🔥 AI ANALYSIS ENDPOINT (FILE)
# ==================================================
@api_view(["POST"])
@permission_classes([AllowAny])
@csrf_exempt
def analyze(request):
    uploaded_file = request.FILES.get("file")
    caption = request.POST.get("caption", "")
    if not uploaded_file:
        return Response({"error": "file is required"}, status=status.HTTP_400_BAD_REQUEST)

    upload_dir = os.path.join(settings.MEDIA_ROOT, "uploads")
    os.makedirs(upload_dir, exist_ok=True)
    relative_path = os.path.join("uploads", uploaded_file.name)
    absolute_path = os.path.join(settings.MEDIA_ROOT, relative_path)
    with default_storage.open(relative_path, "wb+") as destination:
        for chunk in uploaded_file.chunks():
            destination.write(chunk)

    start_time = time.time()
    file_ext = uploaded_file.name.lower().split(".")[-1]
    image_exts = ["jpg", "jpeg", "png", "bmp", "webp"]
    try:
        if file_ext in image_exts:
            import image_pipeline
            ai_output = image_pipeline.process_image(absolute_path, caption=caption)
            input_type = "image"
        else:
            import document_pipeline
            ai_output = document_pipeline.process_document(absolute_path)
            input_type = "document"
    except Exception as e:
        return Response({"status": "error", "message": str(e)}, status=status.HTTP_500_INTERNAL_SERVER_ERROR)

    processing_time = int((time.time() - start_time) * 1000)
    consequence_graph = build_consequence_graph(ai_output, input_type=input_type)
    metadata_exposure = calculate_metadata_exposure(ai_output, input_type=input_type)
    features = build_features(ai_output, input_type)
    risk_score = compute_risk_score(features)
    explainability = explain_risk(features, compute_risk_score)

    analysis_result = {
        "input_type": input_type,
        "ai_output": ai_output,
        "consequence_graph": consequence_graph,
        "metadata_exposure": metadata_exposure,
        "risk_score": risk_score,
        "explainability": explainability,
        "meta": {"processing_time_ms": processing_time}
    }

    simulation_id = None
    if request.user.is_authenticated:
        sim = Simulation.objects.create(
            user=request.user,
            file_name=uploaded_file.name,
            file_type=input_type,
            file_url=relative_path,
            risk_score=float(risk_score.get("score", 0)),
            risk_level=risk_score.get("level", "LOW"),
            analysis_data=analysis_result
        )
        simulation_id = sim.id

    return Response({"status": "success", "simulation_id": simulation_id, **analysis_result}, status=status.HTTP_200_OK)

# ----------------- History -----------------
@api_view(["GET", "DELETE"])
@permission_classes([IsAuthenticated])
def get_simulations(request):
    if request.method == "GET":
        simulations = Simulation.objects.filter(user=request.user)
        serializer = SimulationSerializer(simulations, many=True)
        return Response(serializer.data)
    elif request.method == "DELETE":
        Simulation.objects.filter(user=request.user).delete()
        return Response({"message": "All simulations deleted"}, status=status.HTTP_204_NO_CONTENT)

# ----------------- Simulation Details -----------------
@api_view(["GET", "DELETE"])
@permission_classes([IsAuthenticated])
def get_simulation_detail(request, pk):
    try:
        simulation = Simulation.objects.get(pk=pk, user=request.user)
        if request.method == "GET":
            serializer = SimulationSerializer(simulation)
            return Response(serializer.data)
        elif request.method == "DELETE":
            simulation.delete()
            return Response({"message": "Simulation deleted"}, status=status.HTTP_204_NO_CONTENT)
    except Simulation.DoesNotExist:
        return Response({"error": "Not found"}, status=status.HTTP_404_NOT_FOUND)

# ----------------- Dashboard Stats -----------------
@api_view(["GET"])
@permission_classes([IsAuthenticated])
def dashboard_stats(request):
    sims = Simulation.objects.filter(user=request.user)
    total_scanned = sims.count()
    avg_risk = sims.aggregate(Avg('risk_score'))['risk_score__avg'] or 0
    safety_score = 100 - avg_risk
    privacy_leaks = sims.filter(risk_level__in=['HIGH', 'MEDIUM', 'CRITICAL']).count()
    hidden_data = 0
    for s in sims:
        exposure = s.analysis_data.get('metadata_exposure', {})
        if isinstance(exposure, list):
            hidden_data += len(exposure)
        elif isinstance(exposure, dict):
            hidden_data += sum(len(v) if isinstance(v, list) else 1 for v in exposure.values())
    return Response({
        "total_scanned": total_scanned,
        "privacy_leaks": privacy_leaks,
        "hidden_data": hidden_data,
        "safety_score": round(safety_score, 1)
    })
