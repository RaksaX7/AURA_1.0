from urllib.parse import parse_qs
from channels.middleware import BaseMiddleware
from channels.db import database_sync_to_async
from django.contrib.auth.models import AnonymousUser
from rest_framework_simplejwt.tokens import AccessToken
from rest_framework_simplejwt.exceptions import InvalidToken, TokenError
from django.contrib.auth.models import User

@database_sync_to_async
def get_user_from_token(token_key):
    try:
        access_token = AccessToken(token_key)
        user_id = access_token.get('user_id')
        if not user_id:
            print("JWT Middleware: Token missing user_id")
            return AnonymousUser()
        return User.objects.get(id=user_id)
    except User.DoesNotExist:
        print(f"JWT Middleware: User {user_id} not found")
        return AnonymousUser()
    except (InvalidToken, TokenError) as e:
        print(f"JWT Middleware: Token error: {str(e)}")
        return AnonymousUser()
    except Exception as e:
        print(f"JWT Middleware: Unexpected error: {str(e)}")
        return AnonymousUser()

class JWTAuthMiddleware(BaseMiddleware):
    async def __call__(self, scope, receive, send):
        try:
            query_string = scope.get('query_string', b'').decode()
            query_params = parse_qs(query_string)
            
            token = query_params.get('token')
            if token:
                scope['user'] = await get_user_from_token(token[0])
            else:
                scope['user'] = AnonymousUser()
        except Exception as e:
            print(f"JWT Middleware Call Error: {str(e)}")
            scope['user'] = AnonymousUser()

        return await super().__call__(scope, receive, send)
