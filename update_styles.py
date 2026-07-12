import re

def process_officer(file_path):
    with open(file_path, 'r') as f:
        content = f.read()

    # Apply mappings
    replacements = [
        (r'bg-slate-900', 'bg-white'),
        (r'bg-slate-950', 'bg-slate-50'),
        (r'border-slate-800/60', 'border-slate-200'),
        (r'border-slate-800/80', 'border-slate-200'),
        (r'border-slate-800', 'border-slate-200'),
        (r'border-slate-700/80', 'border-slate-300'),
        (r'border-slate-700', 'border-slate-300'),
        (r'text-slate-100', 'text-slate-800'),
        (r'text-slate-200', 'text-slate-700'),
        (r'text-slate-300', 'text-slate-600'),
        (r'text-slate-400', 'text-slate-500'),
        (r'text-slate-500', 'text-slate-400'),
        (r'text-white', 'text-slate-800'), # Except buttons, we'll fix later
        (r'text-cyan-400', 'text-emerald-600'),
        (r'text-cyan-300', 'text-emerald-500'),
        (r'bg-cyan-500', 'bg-emerald-600'),
        (r'bg-cyan-400', 'bg-emerald-500'),
        (r'bg-slate-800', 'bg-slate-100'),
        (r'bg-slate-750', 'bg-slate-200'),
        (r'border-slate-750', 'border-slate-200'),
        (r'text-slate-950', 'text-white'),
        (r'shadow-lg', 'shadow-sm'),
    ]

    for old, new in replacements:
        content = re.sub(old, new, content)

    # Fix buttons text that became text-slate-800
    content = content.replace('text-white bg-emerald-600', 'text-white bg-emerald-600')
    
    # We replaced text-white with text-slate-800 globally, so buttons with emerald/red/cyan backgrounds might look weird.
    # We will adjust specific button text colors.
    content = re.sub(r'bg-emerald-(400|500|600)(.*?)text-slate-800', r'bg-emerald-\1\2text-white', content)
    content = re.sub(r'bg-red-(900|850|950)(.*?)text-slate-800', r'bg-red-600\2text-white', content)
    content = content.replace('bg-red-900', 'bg-red-600')
    content = content.replace('bg-red-850', 'bg-red-500')
    content = content.replace('bg-red-950', 'bg-red-50')
    content = content.replace('text-red-400', 'text-red-600')
    
    with open(file_path, 'w') as f:
        f.write(content)

def process_citizen(file_path):
    with open(file_path, 'r') as f:
        content = f.read()

    # Sleek Interface styling updates
    replacements = [
        (r'border-slate-100', 'border-slate-200'),
        (r'shadow-xs', 'shadow-sm'),
        (r'bg-slate-50/50', 'bg-white hover:border-emerald-300'),
        (r'bg-slate-50/40', 'bg-white hover:border-emerald-300'),
        (r'bg-slate-50 hover:bg-slate-50', 'bg-white hover:border-emerald-300'),
    ]

    for old, new in replacements:
        content = re.sub(old, new, content)
        
    with open(file_path, 'w') as f:
        f.write(content)

process_officer('src/pages/OfficerDashboard.tsx')
process_citizen('src/pages/CitizenDashboard.tsx')

