import re

def process_login(file_path):
    with open(file_path, 'r') as f:
        content = f.read()

    # Apply mappings for Login.tsx to be Sleek (light mode)
    replacements = [
        (r'bg-slate-950', 'bg-slate-50'),
        (r'bg-slate-900/90', 'bg-white'),
        (r'bg-slate-900', 'bg-white'),
        (r'border-slate-800/80', 'border-slate-200'),
        (r'border-slate-800', 'border-slate-200'),
        (r'border-slate-700', 'border-slate-300'),
        (r'text-slate-100', 'text-slate-800'),
        (r'text-slate-200', 'text-slate-700'),
        (r'text-slate-300', 'text-slate-600'),
        (r'text-slate-400', 'text-slate-500'),
        (r'text-slate-500', 'text-slate-400'),
        (r'text-white', 'text-slate-800'),
        (r'text-emerald-400', 'text-emerald-600'),
        (r'text-cyan-400', 'text-emerald-600'), # Make Officer cyan -> emerald (since sleek is emerald/slate)
        (r'bg-emerald-600/30', 'bg-emerald-100'),
        (r'border-emerald-500/20', 'border-emerald-200'),
        (r'bg-cyan-600/30', 'bg-emerald-100'),
        (r'border-cyan-500/20', 'border-emerald-200'),
        (r'shadow-2xl', 'shadow-lg'),
        (r'shadow-xl', 'shadow-sm'),
        (r'bg-slate-950/60', 'bg-slate-50'),
        (r'bg-slate-950', 'bg-slate-50'),
        (r'text-slate-950', 'text-white'),
        (r'bg-emerald-400 hover:bg-emerald-300', 'bg-emerald-600 hover:bg-emerald-700'),
        (r'bg-cyan-400 hover:bg-cyan-300', 'bg-emerald-600 hover:bg-emerald-700'),
        (r'shadow-cyan-500/10', 'shadow-emerald-500/10'),
        (r'focus:border-cyan-500/50', 'focus:border-emerald-500/50'),
        (r'focus:ring-cyan-500/20', 'focus:ring-emerald-500/20'),
        (r'focus:border-emerald-500/50', 'focus:border-emerald-500'),
        (r'text-emerald-400', 'text-emerald-600'),
        (r'text-cyan-400', 'text-emerald-600'),
    ]

    for old, new in replacements:
        content = re.sub(old, new, content)
        
    with open(file_path, 'w') as f:
        f.write(content)

process_login('src/pages/Login.tsx')

