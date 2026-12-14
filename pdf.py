# -*- coding: utf-8 -*-
"""
Script de compilation du Rapport Technique Universitaire Officiel (Format PDF Académique).
Exécuter simplement : python pdf.py
"""
import os
import sys
import subprocess

def main():
    script_dir = os.path.dirname(os.path.abspath(__file__))
    academic_script = os.path.join(script_dir, "generate_academic_pdf.py")
    
    # Python 3.14 with reportlab
    py_bin = r"C:\Users\L13\AppData\Local\Python\pythoncore-3.14-64\python.exe"
    if not os.path.exists(py_bin):
        py_bin = sys.executable

    cmd = [py_bin, academic_script]
    res = subprocess.run(cmd)
    sys.exit(res.returncode)

if __name__ == "__main__":
    main()
