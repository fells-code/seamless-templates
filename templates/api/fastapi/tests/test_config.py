from __future__ import annotations

import pytest

from app import config


def complete() -> dict[str, str]:
    return {
        "AUTH_SERVER_URL": "http://localhost:5312",
        "COOKIE_SIGNING_KEY": "cookie-secret-cookie-secret-cookie-secret",
        "SEAMLESS_SERVICE_TOKEN": "service-secret-service-secret-service-secret",
        "JWKS_KID": "dev-main",
        "DB_HOST": "localhost",
        "DB_PORT": "5432",
        "DB_NAME": "seamless_api",
        "DB_USER": "myuser",
        "DB_PASSWORD": "my pass@word",
        "UI_ORIGINS": "http://localhost:5173, http://localhost:5174",
    }


def test_a_complete_environment_loads() -> None:
    cfg = config.load(complete())
    assert cfg.port == 3000
    assert cfg.cookie_prefix == "seamless-"
    assert not cfg.serve_admin_console and not cfg.development
    assert cfg.ui_origins == ("http://localhost:5173", "http://localhost:5174")
    assert cfg.database_url == (
        "postgresql://myuser:my%20pass%40word@localhost:5432/seamless_api?sslmode=disable"
    )
    assert cfg.audience == "http://localhost:5312"
    assert "cookie-secret" not in repr(cfg)


def test_every_problem_is_reported_at_once() -> None:
    with pytest.raises(config.ConfigError) as err:
        config.load({})
    for want in [
        "5 environment problems",
        "AUTH_SERVER_URL",
        "COOKIE_SIGNING_KEY",
        "SEAMLESS_SERVICE_TOKEN",
        "JWKS_KID",
        "Set DATABASE_URL, or all of",
    ]:
        assert want in str(err.value)


def test_a_partial_database_configuration_names_what_is_missing() -> None:
    values = complete()
    del values["DB_NAME"]
    with pytest.raises(config.ConfigError, match=r"\(missing DB_NAME\)"):
        config.load(values)


def test_the_issuer_is_the_audience_when_set() -> None:
    assert config.load({**complete(), "AUTH_SERVER_ISSUER": "http://auth:5312"}).audience == (
        "http://auth:5312"
    )


@pytest.mark.parametrize(
    ("url", "reject", "want", "problem"),
    [
        ("postgres://a:b@db.example:5432/app", "", "postgres://a:b@db.example:5432/app", None),
        (
            "postgres://a:b@db.example/app?sslmode=require",
            "",
            "postgres://a:b@db.example/app?sslmode=verify-full",
            None,
        ),
        (
            "postgres://a:b@db.example/app?sslmode=require",
            "false",
            "postgres://a:b@db.example/app?sslmode=require",
            None,
        ),
        (
            "postgres://a:b@db.example/app?sslmode=verify-ca",
            "",
            "postgres://a:b@db.example/app?sslmode=verify-ca",
            None,
        ),
        ("postgres://USER:PASSWORD@db.example/app", "", None, "placeholders"),
        ("mysql://x", "", None, "not a valid connection string"),
    ],
)
def test_database_urls(url: str, reject: str, want: str | None, problem: str | None) -> None:
    values = {**complete(), "DATABASE_URL": url, "DB_SSL_REJECT_UNAUTHORIZED": reject}
    got, found = config.resolve_database_url(lambda name: values.get(name, "").strip())
    if problem:
        assert found is not None and problem in found
    else:
        assert found is None and got == want


def test_the_example_secrets_are_refused() -> None:
    env = {
        **complete(),
        "COOKIE_SIGNING_KEY": "dev-only-cookie-signing-key-replace-me",
        "SEAMLESS_SERVICE_TOKEN": "GRAB_FROM_SEAMLESS_AUTH_PORTAL_DEV",
    }
    with pytest.raises(config.ConfigError) as err:
        config.load(env)
    assert "2 environment problems" in str(err.value)
    assert "COOKIE_SIGNING_KEY is still the example value" in str(err.value)
    assert "SEAMLESS_SERVICE_TOKEN is still the example value" in str(err.value)


def test_the_example_secrets_are_refused_in_development_too() -> None:
    env = {
        **complete(),
        "APP_ENV": "development",
        "COOKIE_SIGNING_KEY": "dev-only-cookie-signing-key-replace-me",
    }
    with pytest.raises(config.ConfigError) as err:
        config.load(env)
    assert "COOKIE_SIGNING_KEY is still the example value" in str(err.value)


def test_the_example_database_password_is_refused_outside_development() -> None:
    values = {**complete(), "DB_PASSWORD": "mypassword"}
    with pytest.raises(config.ConfigError, match="database password"):
        config.load(values)
    assert config.load({**values, "APP_ENV": "development"}).development


def test_the_example_database_password_in_database_url_is_refused_outside_development() -> None:
    values = {**complete(), "DATABASE_URL": "postgres://myuser:mypassword@db:5432/app"}
    with pytest.raises(config.ConfigError, match="database password"):
        config.load(values)
    assert config.load({**values, "APP_ENV": "development"}).development


def test_a_wildcard_ui_origin_is_refused() -> None:
    with pytest.raises(config.ConfigError, match=r"UI_ORIGINS cannot be \*"):
        config.load({**complete(), "UI_ORIGINS": "http://localhost:5173, *"})
