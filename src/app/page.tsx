"use client";

import Link from "next/link";
import { Button } from "@/components/ui/button";
import { Shield, ArrowRight, Bell, FileText, CheckCircle, Sun, Moon } from "lucide-react";
import Image from "next/image";
import { useTheme } from "@/context/ThemeContext";
import { useEffect, useState } from "react";

export default function Home() {
  const { resolvedTheme, toggleTheme } = useTheme();
  const [mounted, setMounted] = useState(false);

  useEffect(() => {
    setMounted(true);
  }, []);

  const isDark = mounted && resolvedTheme === "dark";

  return (
    <div className="flex min-h-screen flex-col bg-background text-foreground antialiased selection:bg-primary selection:text-white">
      {/* Navigation */}
      <nav className="fixed w-full bg-background/90 backdrop-blur-md border-b border-border z-50 transition-all duration-300">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
          <div className="flex justify-between items-center h-20">
            {/* Left: Direcciones Departamentales Logo */}
            <div className="flex items-center">
              <Image
                src="/logos/Logotipos Direcciones Departamentales-Cochabamba.png"
                alt="Direcciones Departamentales - Cochabamba"
                width={160}
                height={64}
                className="h-auto w-auto max-h-14 md:max-h-16 object-contain"
              />
            </div>

            {/* Center: Logo */}
            <div className="flex items-center gap-2 flex-1 justify-center">
              <span className="font-bold text-sm md:text-base lg:text-lg text-foreground tracking-tight text-center">
                Plataforma Inteligente Escuelas Seguras - PIES
              </span>
            </div>

            {/* Right: CHILDFUND-CEMSE Logo and Actions */}
            <div className="flex items-center gap-4">
              <div className="hidden md:flex items-center">
                <Image
                  src="/logos/Logos CHILDFUND-CEMSE horizontal.png"
                  alt="CHILDFUND - CEMSE"
                  width={160}
                  height={64}
                  className="h-auto w-auto max-h-14 md:max-h-16 object-contain"
                />
              </div>

              {/* Dark Mode Toggle */}
              <button
                onClick={toggleTheme}
                className="p-2 rounded-full text-muted-foreground hover:bg-muted hover:text-foreground transition-colors"
                aria-label="Toggle Dark Mode"
              >
                {mounted ? (
                  isDark ? (
                    <Sun className="w-5 h-5" />
                  ) : (
                    <Moon className="w-5 h-5" />
                  )
                ) : (
                  <Moon className="w-5 h-5" />
                )}
              </button>

              <Link href="/sign-in">
                <Button className="bg-primary hover:bg-primary/90 text-primary-foreground px-6 py-2.5 rounded-full font-semibold shadow-lg shadow-primary/20 hover:shadow-xl transition-all transform hover:-translate-y-0.5">
                  Iniciar Sesión
                </Button>
              </Link>
            </div>
          </div>
        </div>
      </nav>

      {/* Main Content */}
      <main id="main-content">
        {/* Hero Section */}
        <section className="relative pt-32 pb-20 lg:pt-40 lg:pb-28 overflow-hidden bg-gradient-to-b from-background to-muted/30">
          <div className="absolute inset-0 hero-pattern z-0"></div>
          <div className="relative max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 z-10">
            <div className="grid lg:grid-cols-2 gap-12 items-center">
              <div className="fade-in-up">
                <div className="inline-flex items-center px-4 py-1.5 rounded-full bg-accent border border-secondary/20 text-secondary font-semibold text-sm mb-6 shadow-sm">
                  <span className="relative flex h-2 w-2 mr-2">
                    <span className="animate-ping absolute inline-flex h-full w-full rounded-full bg-secondary opacity-75"></span>
                    <span className="relative inline-flex rounded-full h-2 w-2 bg-secondary"></span>
                  </span>
                  Plataforma Oficial
                </div>
                <h1 className="text-4xl lg:text-5xl font-bold text-foreground leading-tight mb-6">
                  <span className="text-primary relative inline-block">
                    Plataforma Inteligente Escuelas Seguras - PIES
                    <span className="absolute bottom-1 left-0 w-full h-2 bg-secondary/30 -z-10 rounded-sm dark:bg-secondary/20"></span>
                  </span>
                </h1>
                <p className="text-xl text-muted-foreground mb-8 leading-relaxed">
                  Una solución integral diseñada para documentar y prevenir la violencia escolar.
                  Proporcionamos a los docentes las herramientas necesarias para construir un
                  entorno educativo pacífico y seguro.
                </p>
                        <div className="flex flex-col sm:flex-row gap-4">
                          <Link href="/sign-in">
                            <Button
                              size="lg"
                              className="bg-primary hover:bg-primary/90 text-primary-foreground text-lg px-8 py-4 rounded-full font-bold shadow-lg shadow-primary/30 hover:shadow-xl transition-all flex items-center justify-center gap-2"
                            >
                              Acceso Docentes
                              <ArrowRight className="h-5 w-5" />
                            </Button>
                          </Link>
                          <Button
                            variant="outline"
                            size="lg"
                            className="bg-card border-2 border-border hover:border-secondary hover:text-secondary text-muted-foreground px-8 py-4 rounded-full font-bold transition-all shadow-sm hover:shadow-md"
                          >
                            Conocer el Proyecto
                          </Button>
                        </div>
              </div>

              {/* Hero Illustration: Flat Tech Style */}
              <div className="relative flex items-center justify-center animate-float">
                <svg
                  viewBox="0 0 500 400"
                  xmlns="http://www.w3.org/2000/svg"
                  className="w-full h-auto max-w-lg"
                >
                  <defs>
                    <linearGradient id="scanGradient" x1="0%" y1="0%" x2="0%" y2="100%">
                      <stop offset="0%" style={{ stopColor: "white", stopOpacity: 0 }} />
                      <stop offset="50%" style={{ stopColor: "white", stopOpacity: 0.8 }} />
                      <stop offset="100%" style={{ stopColor: "white", stopOpacity: 0 }} />
                    </linearGradient>
                    <clipPath id="screenClip">
                      <rect x="150" y="130" width="185" height="140" />
                    </clipPath>
                  </defs>

                  {/* Background Blob */}
                  <path
                    d="M410.5,310.5Q380,371,310.5,389.5Q241,408,181.5,373.5Q122,339,97,272.5Q72,206,108.5,148Q145,90,211.5,70.5Q278,51,340,88Q402,125,421.5,187.5Q441,250,410.5,310.5Z"
                    className="fill-muted"
                    opacity="0.8"
                  />

                  {/* Main Laptop */}
                  <rect
                    x="100"
                    y="280"
                    width="300"
                    height="20"
                    rx="4"
                    className="fill-gray-800 dark:fill-gray-700"
                  />
                  <path
                    d="M120 280 L 380 280 L 360 120 L 140 120 Z"
                    className="fill-gray-300 dark:fill-gray-600"
                  />
                  <path
                    d="M150 270 L 350 270 L 335 130 L 165 130 Z"
                    className="fill-white dark:fill-gray-900"
                  />

                  {/* Screen Content */}
                  <rect
                    x="175"
                    y="140"
                    width="150"
                    height="20"
                    rx="2"
                    className="fill-gray-200 dark:fill-gray-800"
                  />
                  <rect
                    x="175"
                    y="170"
                    width="30"
                    height="90"
                    rx="2"
                    className="fill-primary"
                  />
                  <rect
                    x="215"
                    y="170"
                    width="100"
                    height="40"
                    rx="2"
                    className="fill-secondary"
                    opacity="0.2"
                  />
                  <rect
                    x="215"
                    y="220"
                    width="100"
                    height="40"
                    rx="2"
                    className="fill-gray-200 dark:fill-gray-800"
                  />

                  {/* Floating Shield */}
                  <g transform="translate(340, 160)">
                    <path
                      d="M40 0 C 70 0, 80 20, 80 40 C 80 80, 40 100, 40 100 C 40 100, 0 80, 0 40 C 0 20, 10 0, 40 0 Z"
                      className="fill-primary"
                    />
                    <path
                      d="M40 20 V 60"
                      stroke="white"
                      strokeWidth="4"
                      strokeLinecap="round"
                    />
                    <path
                      d="M25 40 H 55"
                      stroke="white"
                      strokeWidth="4"
                      strokeLinecap="round"
                    />

                    {/* Scanned Line */}
                    <rect
                      x="0"
                      y="0"
                      width="80"
                      height="100"
                      fill="url(#scanGradient)"
                      className="animate-scan pointer-events-none mix-blend-overlay"
                    />
                  </g>

                  {/* Floating Decor */}
                  <circle
                    cx="100"
                    cy="150"
                    r="10"
                    className="fill-secondary animate-bounce"
                  />
                  <circle cx="420" cy="280" r="6" className="fill-primary" />
                  <rect
                    x="80"
                    y="200"
                    width="40"
                    height="6"
                    rx="3"
                    className="fill-gray-300 dark:fill-gray-600"
                    transform="rotate(-15)"
                  />
                </svg>
              </div>
            </div>
          </div>
        </section>

        {/* Purpose/Features Section */}
        <section
          id="proposito"
          className="py-24 bg-background relative"
        >
          <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
            <div className="text-center max-w-3xl mx-auto mb-16">
              <h2 className="text-primary font-semibold tracking-wide uppercase text-sm mb-3">
                Nuestro Propósito
              </h2>
              <h2 className="text-3xl md:text-4xl font-bold text-foreground mb-4">
                Transparencia y Acción Rápida
              </h2>
              <p className="text-xl text-muted-foreground">
                La Plataforma Inteligente Escuelas Seguras no es solo un sistema de registro; es
                una herramienta para transformar la cultura escolar.
              </p>
            </div>

            <div className="grid md:grid-cols-3 gap-8">
              {/* Feature 1: Seguridad de Datos */}
              <div className="group rounded-2xl bg-card border border-border hover:border-primary/30 hover:shadow-xl hover:shadow-primary/5 transition-all duration-300 overflow-hidden">
                <div className="h-56 bg-accent/30 flex items-center justify-center p-6 relative overflow-hidden">
                  <div className="absolute w-[140px] h-[140px] rounded-full bg-background opacity-60" style={{ top: '50%', left: '50%', transform: 'translate(-50%, -50%)' }}></div>
                  <svg
                    viewBox="0 0 200 150"
                    className="w-full h-full transform group-hover:scale-105 transition-transform duration-500 relative z-10"
                  >
                    {/* Laptop */}
                    <path
                      d="M40 110 L 160 110 L 160 120 C 160 122, 158 124, 155 124 H 45 C 42 124, 40 122, 40 120 Z"
                      className="fill-gray-800 dark:fill-gray-600"
                    />
                    <rect
                      x="50"
                      y="40"
                      width="100"
                      height="70"
                      rx="4"
                      className="fill-gray-200 dark:fill-gray-700"
                    />
                    <rect
                      x="55"
                      y="45"
                      width="90"
                      height="60"
                      className="fill-white dark:fill-gray-900"
                    />

                    {/* Shield */}
                    <path
                      d="M100 55 C 80 55, 75 70, 75 80 C 75 100, 100 115, 100 115 C 100 115, 125 100, 125 80 C 125 70, 120 55, 100 55 Z"
                      className="fill-primary"
                    />
                    <path
                      d="M100 68 V 85"
                      stroke="white"
                      strokeWidth="3"
                      strokeLinecap="round"
                    />
                    <path
                      d="M92 78 H 108"
                      stroke="white"
                      strokeWidth="3"
                      strokeLinecap="round"
                    />

                    {/* Simple Scan Line */}
                    <rect
                      x="75"
                      y="60"
                      width="50"
                      height="2"
                      fill="#fff"
                      className="animate-scan"
                      opacity="0.8"
                    />

                    <circle
                      cx="170"
                      cy="50"
                      r="15"
                      className="fill-secondary"
                      opacity="0.2"
                      style={{ animation: "float 6s ease-in-out infinite" }}
                    />
                    <rect
                      x="20"
                      y="60"
                      width="20"
                      height="4"
                      rx="2"
                      className="fill-primary"
                      opacity="0.2"
                      style={{ animation: "float 6s ease-in-out 3s infinite" }}
                    />
                  </svg>
                </div>
                <div className="p-8">
                  <h3 className="text-xl font-bold text-foreground mb-3">
                    Seguridad de Datos
                  </h3>
                  <p className="text-muted-foreground leading-relaxed">
                    La información recolectada es estrictamente confidencial. Utilizamos
                    encriptación de extremo a extremo y protocolos de anonimato.
                  </p>
                </div>
              </div>

              {/* Feature 2: Archivo Histórico */}
              <div className="group rounded-2xl bg-card border border-border hover:border-primary/30 hover:shadow-xl hover:shadow-primary/5 transition-all duration-300 overflow-hidden">
                <div className="h-56 bg-muted/50 flex items-center justify-center p-6 relative overflow-hidden">
                  <div className="absolute w-[140px] h-[140px] rounded-full bg-background opacity-40" style={{ top: '50%', left: '50%', transform: 'translate(-50%, -50%)' }}></div>
                  <svg
                    viewBox="0 0 200 150"
                    className="w-full h-full transform group-hover:scale-105 transition-transform duration-500 relative z-10"
                  >
                    <path
                      d="M50 70 L 150 70 L 140 130 L 60 130 Z"
                      className="fill-secondary stroke-secondary-dark"
                      strokeWidth="2"
                    />
                    <rect
                      x="65"
                      y="50"
                      width="70"
                      height="60"
                      className="fill-white stroke-gray-300 dark:fill-gray-800 dark:stroke-gray-600"
                      transform="rotate(-5 100 80)"
                    />
                    <rect
                      x="65"
                      y="50"
                      width="70"
                      height="60"
                      className="fill-white stroke-gray-300 dark:fill-gray-800 dark:stroke-gray-600"
                      transform="rotate(5 100 80)"
                    />
                    <path
                      d="M50 70 L 60 50 H 100 L 110 70"
                      className="fill-secondary-light"
                    />

                    {/* Clock */}
                    <g className="animate-float">
                      <circle
                        cx="140"
                        cy="50"
                        r="22"
                        className="fill-white dark:fill-gray-900 stroke-gray-800 dark:stroke-gray-400"
                        strokeWidth="2"
                      />
                      <line
                        x1="140"
                        y1="50"
                        x2="140"
                        y2="35"
                        className="stroke-primary animate-spin-slow origin-center"
                        strokeWidth="2"
                        strokeLinecap="round"
                      />
                      <circle cx="140" cy="50" r="2" className="fill-primary" />
                    </g>
                  </svg>
                </div>
                <div className="p-8">
                  <h3 className="text-xl font-bold text-foreground mb-3">
                    Archivo Histórico
                  </h3>
                  <p className="text-muted-foreground leading-relaxed">
                    Mantiene un historial seguro de todos los reportes, permitiendo identificar
                    patrones de comportamiento y áreas de riesgo.
                  </p>
                </div>
              </div>

              {/* Feature 3: Toma de Decisiones */}
              <div className="group rounded-2xl bg-card border border-border hover:border-primary/30 hover:shadow-xl hover:shadow-primary/5 transition-all duration-300 overflow-hidden">
                <div className="h-56 bg-accent/30 flex items-center justify-center p-6 relative overflow-hidden">
                  <div className="absolute w-[140px] h-[140px] rounded-full bg-background opacity-40" style={{ top: '50%', left: '50%', transform: 'translate(-50%, -50%)' }}></div>
                  <svg
                    viewBox="0 0 200 150"
                    className="w-full h-full transform group-hover:scale-105 transition-transform duration-500 relative z-10"
                  >
                    <rect
                      x="40"
                      y="30"
                      width="120"
                      height="90"
                      rx="2"
                      className="fill-white stroke-gray-300 dark:fill-gray-900 dark:stroke-gray-600"
                      strokeWidth="2"
                    />
                    <line
                      x1="50"
                      y1="50"
                      x2="150"
                      y2="50"
                      className="stroke-gray-200 dark:stroke-gray-700"
                    />
                    <line
                      x1="50"
                      y1="70"
                      x2="150"
                      y2="70"
                      className="stroke-gray-200 dark:stroke-gray-700"
                    />
                    <line
                      x1="50"
                      y1="90"
                      x2="150"
                      y2="90"
                      className="stroke-gray-200 dark:stroke-gray-700"
                    />

                    {/* Animated Bars */}
                    <rect
                      x="55"
                      y="80"
                      width="15"
                      height="30"
                      rx="2"
                      className="fill-secondary animate-grow origin-bottom"
                      opacity="0.6"
                    />
                    <rect
                      x="80"
                      y="60"
                      width="15"
                      height="50"
                      rx="2"
                      className="fill-secondary animate-grow origin-bottom"
                      opacity="0.8"
                      style={{ animationDelay: "0.2s" }}
                    />
                    <rect
                      x="105"
                      y="40"
                      width="15"
                      height="70"
                      rx="2"
                      className="fill-secondary animate-grow origin-bottom"
                      style={{ animationDelay: "0.4s" }}
                    />

                    <path
                      d="M50 90 L 80 70 L 110 50 L 150 30"
                      className="stroke-primary animate-draw"
                      strokeWidth="3"
                      strokeLinecap="round"
                      fill="none"
                    />
                    <circle
                      cx="150"
                      cy="30"
                      r="4"
                      className="fill-primary animate-fade-in"
                      style={{ animationDelay: "1.5s" }}
                    />

                    <g className="animate-float-delayed">
                      <circle
                        cx="135"
                        cy="80"
                        r="20"
                        className="stroke-gray-800 dark:stroke-gray-400"
                        strokeWidth="3"
                        fill="none"
                      />
                      <path
                        d="M150 95 L 165 110"
                        className="stroke-gray-800 dark:stroke-gray-400"
                        strokeWidth="4"
                        strokeLinecap="round"
                      />
                    </g>
                  </svg>
                </div>
                <div className="p-8">
                  <h3 className="text-xl font-bold text-foreground mb-3">
                    Toma de Decisiones
                  </h3>
                  <p className="text-muted-foreground leading-relaxed">
                    Brinda a directores datos concretos para implementar programas de prevención y
                    tomar medidas disciplinarias justas.
                  </p>
                </div>
              </div>
            </div>
          </div>
        </section>

        {/* How It Works */}
        <section
          id="como-funciona"
          className="py-24 bg-muted/30 relative overflow-hidden"
        >
          <div className="absolute top-0 right-0 w-1/2 h-full bg-background skew-x-12 translate-x-20 hidden lg:block border-l border-border"></div>
          <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 relative z-10">
            <div className="grid lg:grid-cols-2 gap-16 items-center">
              <div>
                <h2 className="text-3xl md:text-4xl font-bold text-foreground mb-6">
                  Protocolo de Actuación
                </h2>
                <p className="text-lg text-muted-foreground mb-10">
                  La plataforma sigue un flujo estricto para garantizar la privacidad y la correcta
                  gestión de cada caso.
                </p>

                <div className="space-y-8 relative">
                  {/* Vertical Line Connector */}
                  <div className="absolute left-7 top-0 bottom-0 w-0.5 bg-border -z-10 hidden sm:block"></div>

                            {/* Step 1: Acceso */}
                            <div className="flex gap-6 group">
                              <div className="flex-shrink-0 w-14 h-14 rounded-full bg-card border-2 border-primary flex items-center justify-center shadow-lg relative z-10 overflow-hidden">
                                <Shield className="w-8 h-8 text-primary" />
                              </div>
                    <div>
                      <h4 className="text-xl font-bold text-foreground">Acceso Autorizado</h4>
                      <p className="text-muted-foreground mt-1">
                        Solo el personal docente acreditado puede ingresar al sistema mediante
                        credenciales seguras.
                      </p>
                    </div>
                  </div>

                            {/* Step 2: Documentación */}
                            <div className="flex gap-6 group">
                              <div className="flex-shrink-0 w-14 h-14 rounded-full bg-card border-2 border-secondary flex items-center justify-center shadow-lg relative z-10">
                                <FileText className="w-8 h-8 text-secondary" />
                              </div>
                    <div>
                      <h4 className="text-xl font-bold text-foreground">Documentación</h4>
                      <p className="text-muted-foreground mt-1">
                        El docente registra los detalles objetivos del incidente en un formulario
                        estructurado.
                      </p>
                    </div>
                  </div>

                            {/* Step 3: Notificación */}
                            <div className="flex gap-6 group">
                              <div className="flex-shrink-0 w-14 h-14 rounded-full bg-card border-2 border-primary-light flex items-center justify-center shadow-lg relative z-10">
                                <Bell className="w-8 h-8 text-primary-light animate-ring origin-center" />
                              </div>
                    <div>
                      <h4 className="text-xl font-bold text-foreground">Notificación Interna</h4>
                      <p className="text-muted-foreground mt-1">
                        El sistema alerta automáticamente al departamento de orientación y
                        dirección.
                      </p>
                    </div>
                  </div>

                            {/* Step 4: Resolución */}
                            <div className="flex gap-6 group">
                              <div className="flex-shrink-0 w-14 h-14 rounded-full bg-card border-2 border-muted-foreground flex items-center justify-center shadow-lg relative z-10">
                                <CheckCircle className="w-8 h-8 text-muted-foreground" />
                              </div>
                    <div>
                      <h4 className="text-xl font-bold text-foreground">Resolución</h4>
                      <p className="text-muted-foreground mt-1">
                        Se realiza el seguimiento del caso hasta su cierre, garantizando la
                        intervención adecuada.
                      </p>
                    </div>
                  </div>
                </div>
              </div>
              <div className="relative flex justify-center">
                <div className="bg-card p-8 rounded-2xl shadow-xl border border-border max-w-sm w-full relative overflow-hidden">
                  {/* Header Illustration Background */}
                  <div className="absolute top-0 right-0 p-4 opacity-10">
                    <Shield className="w-32 h-32 text-primary" />
                  </div>

                  <h3 className="text-lg font-bold text-foreground mb-4 border-b border-border pb-2 relative z-10">
                    Información para Padres
                  </h3>
                  <p className="text-sm text-muted-foreground mb-4 relative z-10">
                    Esta plataforma es una herramienta interna de gestión escolar. Si usted es
                    padre o tutor y desea reportar una situación:
                  </p>
                  <ul className="space-y-3 text-sm text-foreground relative z-10">
                    <li className="flex items-start gap-2">
                      <span className="text-primary font-bold">•</span>
                      Contacte directamente a la dirección de la escuela.
                    </li>
                    <li className="flex items-start gap-2">
                      <span className="text-primary font-bold">•</span>
                      Solicite una cita con el departamento de psicología.
                    </li>
                    <li className="flex items-start gap-2">
                      <span className="text-primary font-bold">•</span>
                      Utilice los canales oficiales de comunicación familiar.
                    </li>
                  </ul>
                  <div className="mt-6 pt-4 border-t border-border text-center relative z-10">
                    <span className="text-xs text-muted-foreground">
                      La seguridad es un compromiso de todos.
                    </span>
                  </div>
                </div>
              </div>
            </div>
          </div>
        </section>

        {/* FAQ & Footer */}
        <section id="faq" className="py-24 bg-muted/20 border-t border-border">
          <div className="max-w-3xl mx-auto px-4 sm:px-6 lg:px-8">
            <h2 className="text-3xl font-bold text-center text-foreground mb-12">
              Preguntas Frecuentes
            </h2>
            <div className="space-y-4">
              <div className="bg-card rounded-lg border border-border shadow-sm p-6">
                <h3 className="font-bold text-lg text-foreground mb-2">
                  ¿Es la información confidencial?
                </h3>
                <p className="text-muted-foreground">
                  Sí, la plataforma utiliza estrictos protocolos de seguridad. Solo el personal
                  autorizado (directores, orientadores) tiene acceso a los detalles sensibles de
                  los reportes.
                </p>
              </div>
              <div className="bg-card rounded-lg border border-border shadow-sm p-6">
                <h3 className="font-bold text-lg text-foreground mb-2">
                  ¿Pueden los alumnos acceder al sistema?
                </h3>
                <p className="text-muted-foreground">
                  No. Actualmente, el sistema está diseñado exclusivamente para el uso de docentes
                  y personal administrativo para garantizar la objetividad y formalidad de los
                  registros.
                </p>
              </div>
              <div className="bg-card rounded-lg border border-border shadow-sm p-6">
                <h3 className="font-bold text-lg text-foreground mb-2">
                  ¿Cómo obtengo mis credenciales de acceso?
                </h3>
                <p className="text-muted-foreground">
                  Las credenciales son generadas por el departamento de TI de su institución. Si es
                  docente y no tiene acceso, por favor contacte a su administrador.
                </p>
              </div>
            </div>
          </div>
        </section>

        <section className="py-20">
          <div className="max-w-5xl mx-auto px-4 sm:px-6 lg:px-8">
            <div className="bg-primary rounded-3xl p-10 md:p-16 text-center relative overflow-hidden shadow-2xl">
              <div className="absolute top-0 left-0 -translate-x-1/2 -translate-y-1/2 w-64 h-64 bg-primary-light rounded-full opacity-30"></div>
              <div className="absolute bottom-0 right-0 translate-x-1/2 translate-y-1/2 w-64 h-64 bg-primary-darker rounded-full opacity-30"></div>

              <div className="relative z-10">
                <h2 className="text-3xl md:text-5xl font-bold text-white mb-6">
                  ¿Es docente de la institución?
                </h2>
                <p className="text-primary-foreground/90 text-lg md:text-xl mb-10 max-w-2xl mx-auto">
                  Ingrese al sistema para gestionar o consultar reportes de convivencia escolar.
                </p>
                <div className="flex flex-col sm:flex-row gap-4 justify-center">
                  <Link href="/sign-in">
                    <Button
                      size="lg"
                      className="bg-secondary hover:bg-secondary-dark text-secondary-foreground font-bold py-4 px-8 rounded-full shadow-lg hover:shadow-xl transition-colors"
                    >
                      Iniciar Sesión
                    </Button>
                  </Link>
                  <Button
                    variant="outline"
                    size="lg"
                    className="bg-transparent border-2 border-white text-white font-bold py-4 px-8 rounded-full hover:bg-white/10 transition-colors"
                  >
                    Contactar Soporte
                  </Button>
                </div>
              </div>
            </div>
          </div>
        </section>
      </main>

      <footer className="bg-gray-900 text-gray-300 py-12 border-t border-gray-800">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
          <div className="grid md:grid-cols-4 gap-8 mb-8">
            <div className="col-span-1 md:col-span-2">
              <div className="flex items-center gap-2 mb-4">
                <div className="w-8 h-8 bg-primary rounded-md flex items-center justify-center text-white">
                  <Shield className="h-5 w-5" />
                </div>
                <span className="font-bold text-lg text-white">Plataforma Inteligente Escuelas Seguras - PIES</span>
              </div>
              <p className="text-sm text-gray-400 max-w-sm">
                Comprometidos con la creación de espacios educativos seguros mediante tecnología de
                gestión y análisis de datos.
              </p>
            </div>
            <div>
              <h4 className="text-white font-semibold mb-4">Plataforma</h4>
              <ul className="space-y-2 text-sm">
                <li>
                  <a href="#" className="hover:text-primary transition-colors">
                    Inicio
                  </a>
                </li>
                <li>
                  <a href="#proposito" className="hover:text-primary transition-colors">
                    Propósito
                  </a>
                </li>
                <li>
                  <a href="#" className="hover:text-primary transition-colors">
                    Guía de Usuario
                  </a>
                </li>
              </ul>
            </div>
            <div>
              <h4 className="text-white font-semibold mb-4">Legal</h4>
              <ul className="space-y-2 text-sm">
                <li>
                  <a href="#" className="hover:text-primary transition-colors">
                    Política de Privacidad
                  </a>
                </li>
                <li>
                  <a href="#" className="hover:text-primary transition-colors">
                    Términos de Uso
                  </a>
                </li>
                <li>
                  <a href="#" className="hover:text-primary transition-colors">
                    Seguridad
                  </a>
                </li>
              </ul>
            </div>
          </div>
          <div className="pt-8 border-t border-gray-800 flex flex-col md:flex-row justify-between items-center gap-4">
            <p className="text-sm text-gray-500">
              &copy; 2024 Plataforma Inteligente Escuelas Seguras. Todos los derechos reservados.
            </p>
          </div>
        </div>
      </footer>
    </div>
  );
}
