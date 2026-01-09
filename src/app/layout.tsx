import type { Metadata } from "next";
import { Geist, Geist_Mono } from "next/font/google";
import "./globals.css";
import { Providers } from "@/providers";

const geistSans = Geist({
  variable: "--font-geist-sans",
  subsets: ["latin"],
});

const geistMono = Geist_Mono({
  variable: "--font-geist-mono",
  subsets: ["latin"],
});

export const metadata: Metadata = {
  title: "Plataforma Inteligente Escuelas Seguras - PIES",
  description: "Sistema de gestiÃ³n con autenticaciÃ³n y autorizaciÃ³n",
};

export default function RootLayout({
  children,
}: Readonly<{
  children: React.ReactNode;
}>) {
  const easterEggContent = `
                                                                  
echo " â–ˆâ–ˆâ–ˆâ–ˆâ–ˆâ–ˆ  â–ˆâ–ˆâ–ˆâ–ˆâ–ˆâ–ˆ  â–ˆâ–ˆâ–ˆâ–ˆâ–ˆâ–ˆ  â–ˆâ–ˆ    â–ˆâ–ˆ â–ˆâ–ˆ    â–ˆâ–ˆ â–ˆâ–ˆâ–ˆâ–ˆâ–ˆâ–ˆâ–ˆ     â–ˆâ–ˆ       â–ˆâ–ˆâ–ˆâ–ˆâ–ˆ  â–ˆâ–ˆâ–ˆâ–ˆâ–ˆâ–ˆâ–ˆâ–ˆ ";
echo "â–ˆâ–ˆ      â–ˆâ–ˆ    â–ˆâ–ˆ â–ˆâ–ˆ   â–ˆâ–ˆ â–ˆâ–ˆ    â–ˆâ–ˆ â–ˆâ–ˆ    â–ˆâ–ˆ â–ˆâ–ˆ          â–ˆâ–ˆ      â–ˆâ–ˆ   â–ˆâ–ˆ    â–ˆâ–ˆ    ";
echo "â–ˆâ–ˆ      â–ˆâ–ˆ    â–ˆâ–ˆ â–ˆâ–ˆâ–ˆâ–ˆâ–ˆâ–ˆ  â–ˆâ–ˆ    â–ˆâ–ˆ â–ˆâ–ˆ    â–ˆâ–ˆ â–ˆâ–ˆâ–ˆâ–ˆâ–ˆâ–ˆâ–ˆ     â–ˆâ–ˆ      â–ˆâ–ˆâ–ˆâ–ˆâ–ˆâ–ˆâ–ˆ    â–ˆâ–ˆ    ";
echo "â–ˆâ–ˆ      â–ˆâ–ˆ    â–ˆâ–ˆ â–ˆâ–ˆ   â–ˆâ–ˆ  â–ˆâ–ˆ  â–ˆâ–ˆ  â–ˆâ–ˆ    â–ˆâ–ˆ      â–ˆâ–ˆ     â–ˆâ–ˆ      â–ˆâ–ˆ   â–ˆâ–ˆ    â–ˆâ–ˆ    ";
echo " â–ˆâ–ˆâ–ˆâ–ˆâ–ˆâ–ˆ  â–ˆâ–ˆâ–ˆâ–ˆâ–ˆâ–ˆ  â–ˆâ–ˆ   â–ˆâ–ˆ   â–ˆâ–ˆâ–ˆâ–ˆ    â–ˆâ–ˆâ–ˆâ–ˆâ–ˆâ–ˆ  â–ˆâ–ˆâ–ˆâ–ˆâ–ˆâ–ˆâ–ˆ     â–ˆâ–ˆâ–ˆâ–ˆâ–ˆâ–ˆâ–ˆ â–ˆâ–ˆ   â–ˆâ–ˆ    â–ˆâ–ˆ    ";
echo "                                                                                ";
echo "                                                                                ";
                                                                 
`;

  return (
    <html lang="es" suppressHydrationWarning>
      <head>
        <script
          dangerouslySetInnerHTML={{
            __html: `
              (function(){
                var comment = document.createComment('\\n                                                                  \\n                                                                  \\nâ–„â–ˆâ–ˆâ–ˆâ–ˆâ–ˆ â–„â–ˆâ–ˆâ–ˆâ–ˆâ–„ â–ˆâ–ˆâ–ˆâ–ˆâ–ˆâ–„  â–ˆâ–ˆ  â–ˆâ–ˆ â–ˆâ–ˆ  â–ˆâ–ˆ â–„â–ˆâ–ˆâ–ˆâ–ˆâ–ˆ   â–ˆâ–ˆ     â–„â–ˆâ–ˆâ–ˆâ–ˆâ–„ â–ˆâ–ˆâ–ˆâ–ˆâ–ˆâ–ˆ \\nâ–ˆâ–ˆ     â–ˆâ–ˆ  â–ˆâ–ˆ â–ˆâ–ˆâ–„â–„â–ˆâ–ˆâ–„ â–ˆâ–ˆâ–„â–„â–ˆâ–ˆ â–ˆâ–ˆ  â–ˆâ–ˆ â–€â–€â–€â–„â–„â–„   â–ˆâ–ˆ     â–ˆâ–ˆâ–„â–„â–ˆâ–ˆ   â–ˆâ–ˆ   \\nâ–€â–ˆâ–ˆâ–ˆâ–ˆâ–ˆ â–€â–ˆâ–ˆâ–ˆâ–ˆâ–€ â–ˆâ–ˆ   â–ˆâ–ˆ  â–€â–ˆâ–ˆâ–€  â–€â–ˆâ–ˆâ–ˆâ–ˆâ–€ â–ˆâ–ˆâ–ˆâ–ˆâ–ˆâ–€   â–ˆâ–ˆâ–ˆâ–ˆâ–ˆâ–ˆ â–ˆâ–ˆ  â–ˆâ–ˆ   â–ˆâ–ˆ   \\n                                                                  \\n');
                if(document.documentElement.firstChild){
                  document.documentElement.insertBefore(comment, document.documentElement.firstChild);
                } else {
                  document.documentElement.appendChild(comment);
                }
              })();
            `,
          }}
        />
      </head>
      <body
        className={`${geistSans.variable} ${geistMono.variable} antialiased`}
      >
        <script dangerouslySetInnerHTML={{ __html: \" console.log("  __  __   _   ___  ___   _____   __   ___ ___  _____   ___   _ ___   _      _ _____ \n |  \\/  | /_\\ |   \\| __| | _ ) \\ / /  / __/ _ \\| _ \\ \\ / / | | / __| | |    /_\\_   _|\n | |\\/| |/ _ \\| |) | _|  | _ \\\\ V /  | (_| (_) |   /\\ V /| |_| \\__ \\_| |__ / _ \\| |  \n |_|  |_/_/ \\_\\___/|___| |___/ |_|    \\___\\___/|_|_\\ \\_/  \\___/|___(_)____/_/ \\_\\_|  "); \" }} />
        <pre
          suppressHydrationWarning
          style={{
            position: "absolute",
            left: "-9999px",
            top: "-9999px",
            whiteSpace: "pre",
            fontFamily: "monospace",
            fontSize: "12px",
            margin: 0,
            padding: 0,
            visibility: "hidden",
            pointerEvents: "none",
            display: "block",
          }}
          aria-hidden="true"
        >
          {easterEggContent}
        </pre>
        <Providers>{children}</Providers>
      </body>
    </html>
  );
}

