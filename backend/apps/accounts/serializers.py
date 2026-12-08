import re

from django.contrib.auth import authenticate, get_user_model
from django.contrib.auth.password_validation import validate_password
from django.core.exceptions import ValidationError as DjangoValidationError
from django.db import IntegrityError, transaction
from rest_framework import serializers

User = get_user_model()
DIGITS = str.maketrans("۰۱۲۳۴۵۶۷۸۹٠١٢٣٤٥٦٧٨٩", "01234567890123456789")


def normalize_phone(value):
    value = value.strip().translate(DIGITS)
    if not re.fullmatch(r"09[0-9]{9}", value):
        raise serializers.ValidationError("شماره موبایل باید با 09 شروع شود و ۱۱ رقم باشد.")
    return value


class UserSerializer(serializers.ModelSerializer):
    class Meta:
        model = User
        fields = ("id", "phone", "first_name", "last_name")
        read_only_fields = ("id", "phone")


class RegisterSerializer(serializers.Serializer):
    phone = serializers.CharField(max_length=32)
    password = serializers.CharField(
        write_only=True, max_length=128, trim_whitespace=False, style={"input_type": "password"}
    )
    first_name = serializers.CharField(required=False, allow_blank=True, max_length=150)
    last_name = serializers.CharField(required=False, allow_blank=True, max_length=150)

    def validate_phone(self, value):
        value = normalize_phone(value)
        if User.objects.filter(phone=value).exists():
            raise serializers.ValidationError("این شماره قبلاً ثبت شده است.")
        return value

    def validate(self, attrs):
        candidate = User(
            phone=attrs["phone"],
            first_name=attrs.get("first_name", ""),
            last_name=attrs.get("last_name", ""),
        )
        try:
            validate_password(attrs["password"], user=candidate)
        except DjangoValidationError as exc:
            raise serializers.ValidationError({"password": exc.messages}) from exc
        return attrs

    def create(self, validated):
        try:
            with transaction.atomic():
                return User.objects.create_user(**validated)
        except IntegrityError as exc:
            if User.objects.filter(phone=validated["phone"]).exists():
                raise serializers.ValidationError(
                    {"phone": ["این شماره قبلاً ثبت شده است."]}
                ) from exc
            raise


class LoginSerializer(serializers.Serializer):
    phone = serializers.CharField(max_length=32)
    password = serializers.CharField(
        write_only=True, max_length=128, trim_whitespace=False, style={"input_type": "password"}
    )

    def validate_phone(self, value):
        return normalize_phone(value)

    def validate(self, attrs):
        user = authenticate(
            request=self.context.get("request"),
            username=attrs["phone"],
            password=attrs["password"],
        )
        if user is None:
            raise serializers.ValidationError({"phone": ["شماره یا گذرواژه نادرست است."]})
        attrs["user"] = user
        return attrs
