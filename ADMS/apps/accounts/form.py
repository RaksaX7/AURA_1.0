from django import forms
from django.contrib.auth.forms import AuthenticationForm

class LoginForm(AuthenticationForm):
    username = forms.CharField(
        widget=forms.TextInput(attrs={
            'class': 'w-full bg-transparent border border-white border-opacity-30 rounded-lg px-4 py-3 pl-10 text-white placeholder-white placeholder-opacity-50 focus:outline-none focus:border-white focus:border-opacity-80',
            'placeholder': 'Username'
        })
    )
    password = forms.CharField(
        widget=forms.PasswordInput(attrs={
            'class': 'w-full bg-transparent border border-white border-opacity-30 rounded-lg px-4 py-3 pl-10 text-white placeholder-white placeholder-opacity-50 focus:outline-none focus:border-white focus:border-opacity-80',
            'placeholder': 'Password'
        })
    )
