import { useState, useEffect } from "react";
import {
  Dialog,
  DialogContent,
  DialogHeader,
  DialogTitle,
  DialogFooter,
} from "@/components/ui/dialog";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Textarea } from "@/components/ui/textarea";
import { Checkbox } from "@/components/ui/checkbox";
import { PDFDownloadLink } from "@react-pdf/renderer";
import { ActaPdf, ActaData } from "./ActaPdf";
import { Loader2, FileDown } from "lucide-react";
import { format } from "date-fns";
import { CaseData } from "@/app/(dashboard)/cases/[id]/page";
import { translateRole } from "@/lib/translations";

interface ActaModalProps {
  open: boolean;
  onOpenChange: (open: boolean) => void;
  caseData: CaseData | null;
}

export function ActaModal({ open, onOpenChange, caseData }: ActaModalProps) {
  const [data, setData] = useState<ActaData>({
    lugar: "La Paz",
    fecha: format(new Date(), "dd/MM/yyyy"),
    institucionDeriva: {
      dna: false,
      slim: false,
      ministerioPublico: false,
      centroSalud: false,
      direccionDistrital: false,
      otra: false,
      otraDescripcion: "",
    },
    datosInstitucionales: {
      unidadEducativa: "",
      direccion: "",
      telefono: "",
      personaDeriva: "",
      cargo: "",
    },
    datosPersonaDerivada: {
      nombresApellidos: "",
      edad: "",
      gradoEscolaridad: "",
      fechaNacimiento: "",
      sexo: "",
      direccionDomicilio: "",
      telefono: "",
      nombreMadre: "",
      nombrePadre: "",
    },
    valoracionCaso: {
      motivoReferencia: "",
      tipoViolencia: {
        fisica: false,
        psicologica: false,
        sexual: false,
      },
      ambitoViolencia: {
        familia: false,
        unidadEducativa: false,
        centroEspecial: false,
      },
      referenciasCaso: "",
    },
    seguimiento: {
      fechaContrareferencia: "",
      accionesRealizadas: "",
      accionesRecomendadas: ["", "", ""],
    },
  });

  useEffect(() => {
    if (open && caseData) {
      // Helper to translate location
      const getLocation = () => {
        if (caseData.location === "OTHER" && caseData.customLocation) {
          return caseData.customLocation;
        }
        const locationMap: Record<string, string> = {
          CLASSROOM: "Sala de clases",
          HALLWAY: "Pasillo",
          BATHROOM: "Baño",
          PLAYGROUND: "Patio de recreo",
          CAFETERIA: "Cafetería",
          GYM: "Gimnasio",
          PARKING: "Estacionamiento",
          BUS: "Bus escolar",
          ONLINE: "En línea/Virtual",
          OTHER: "Otro",
        };
        return locationMap[caseData.location] || caseData.location;
      };

      // Helper to format date
      const getFormattedDate = () => {
        if (!caseData.incidentDate) return format(new Date(), "dd/MM/yyyy");
        try {
          // Parse the date string and create a date object without timezone conversion
          // Handle both ISO string format and date string format
          const dateStr = caseData.incidentDate;
          // If it's an ISO string, extract just the date part (YYYY-MM-DD)
          const dateOnly = dateStr.split('T')[0];
          const [year, month, day] = dateOnly.split('-').map(Number);
          // Create date in local timezone to avoid timezone conversion issues
          const date = new Date(year, month - 1, day);
          return format(date, "dd/MM/yyyy");
        } catch {
          return format(new Date(), "dd/MM/yyyy");
        }
      };

      // Helper to format birth date from age (approximate)
      const getBirthDateFromAge = (age?: number) => {
        if (!age) return "";
        const birthYear = new Date().getFullYear() - age;
        return `Aprox. ${birthYear}`;
      };

      // Initial pre-fill from caseData
      setData(prev => ({
        ...prev,
        lugar: getLocation(),
        fecha: getFormattedDate(),
        datosInstitucionales: {
          ...prev.datosInstitucionales,
          unidadEducativa: caseData.school?.name || "",
          personaDeriva: caseData.creator?.name || "",
          cargo: caseData.creator?.role
            ? translateRole(caseData.creator.role)
            : "",
        },
        datosPersonaDerivada: {
          ...prev.datosPersonaDerivada,
          nombresApellidos: caseData.victimName || "",
          edad: caseData.victimAge?.toString() || "",
          gradoEscolaridad:
            caseData.victimGrade ||
            (caseData.victimLevel && caseData.victimSection
              ? `${caseData.victimLevel} - ${caseData.victimSection}`
              : caseData.victimLevel || ""),
          fechaNacimiento: getBirthDateFromAge(caseData.victimAge),
          sexo:
            caseData.victimGender === "MALE"
              ? "Masculino"
              : caseData.victimGender === "FEMALE"
                ? "Femenino"
                : "",
        },
        valoracionCaso: {
          ...prev.valoracionCaso,
          motivoReferencia: caseData.description || "",
          tipoViolencia: {
            fisica:
              (caseData.violenceTypes as string[])?.includes("PHYSICAL") ||
              (caseData.violenceTypes as string[])?.includes(
                "PHYSICAL_VIOLENCE"
              ) ||
              (caseData.violenceType as string) === "PHYSICAL" ||
              (caseData.violenceType as string) === "PHYSICAL_VIOLENCE" ||
              false,
            psicologica:
              (caseData.violenceTypes as string[])?.includes("PSYCHOLOGICAL") ||
              (caseData.violenceTypes as string[])?.includes(
                "PSYCHOLOGICAL_VIOLENCE"
              ) ||
              (caseData.violenceType as string) === "PSYCHOLOGICAL" ||
              (caseData.violenceType as string) === "PSYCHOLOGICAL_VIOLENCE" ||
              false,
            sexual:
              (caseData.violenceTypes as string[])?.includes(
                "SEXUAL_VIOLENCE"
              ) ||
              (caseData.violenceTypes as string[])?.includes("RAPE") ||
              (caseData.violenceTypes as string[])?.includes("SEXUAL_ABUSE") ||
              (caseData.violenceTypes as string[])?.includes("SEXUAL") ||
              (caseData.violenceType as string) === "SEXUAL_VIOLENCE" ||
              (caseData.violenceType as string) === "SEXUAL" ||
              false,
          },
          ambitoViolencia: {
            ...prev.valoracionCaso.ambitoViolencia,
            unidadEducativa:
              caseData.location === "CLASSROOM" ||
              caseData.location === "PLAYGROUND" ||
              caseData.location === "BATHROOM" ||
              caseData.location === "HALLWAY" ||
              caseData.location === "CAFETERIA" ||
              caseData.location === "GYM",
          },
        },
      }));

      // Fetch Referrals
      if (caseData.id) {
        fetch(`/api/referrals?caseId=${caseData.id}`)
          .then(res => res.json())
          .then(data => {
            if (data.referrals && Array.isArray(data.referrals)) {
              const referrals = data.referrals;
              interface ReferralData {
                referralType: string;
                destination?: string;
              }
              setData(prev => ({
                ...prev,
                institucionDeriva: {
                  dna: referrals.some(
                    (r: ReferralData) => r.referralType === "DNA"
                  ),
                  slim: referrals.some(
                    (r: ReferralData) => r.referralType === "SLIM"
                  ),
                  ministerioPublico: referrals.some(
                    (r: ReferralData) => r.referralType === "MP"
                  ),
                  centroSalud: referrals.some(
                    (r: ReferralData) => r.referralType === "SALUD"
                  ),
                  direccionDistrital: referrals.some(
                    (r: ReferralData) => r.referralType === "DDE"
                  ),
                  otra: referrals.some(
                    (r: ReferralData) =>
                      !["DNA", "SLIM", "MP", "SALUD", "DDE"].includes(
                        r.referralType
                      )
                  ),
                  otraDescripcion: referrals
                    .filter(
                      (r: ReferralData) =>
                        !["DNA", "SLIM", "MP", "SALUD", "DDE"].includes(
                          r.referralType
                        )
                    )
                    .map((r: ReferralData) => r.destination)
                    .join(", "),
                },
              }));
            }
          })
          .catch(err => console.error("Error fetching referrals:", err));
      }

      // Fetch School Details if available
      if (caseData.school?.id) {
        fetch(`/api/schools/${caseData.school.id}`)
          .then(res => {
            if (res.ok) return res.json();
            throw new Error("Failed to fetch school");
          })
          .then(schoolData => {
            if (schoolData) {
              setData(prev => ({
                ...prev,
                datosInstitucionales: {
                  ...prev.datosInstitucionales,
                  unidadEducativa:
                    schoolData.name ||
                    prev.datosInstitucionales.unidadEducativa,
                  direccion: schoolData.address || "",
                  telefono: schoolData.phone || "",
                  personaDeriva: schoolData.directorName || "",
                },
              }));
            }
          })
          .catch(() => {
            // Ignore error
          });
      }
    }
  }, [open, caseData]);

  const updateField = (
    section:
      | "datosInstitucionales"
      | "datosPersonaDerivada"
      | "valoracionCaso"
      | "seguimiento",
    field: string,
    value: string | boolean | string[]
  ) => {
    setData(prev => ({
      ...prev,
      [section]: {
        ...prev[section],
        [field]: value,
      },
    }));
  };

  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent className="flex max-h-[90vh] max-w-4xl flex-col overflow-hidden">
        <DialogHeader className="flex-shrink-0">
          <DialogTitle>Generar Protocolo de Acta</DialogTitle>
        </DialogHeader>

        <div className="flex-1 overflow-y-auto pr-4">
          <div className="space-y-6 py-4">
            {/* Header Info */}
            <div className="grid grid-cols-2 gap-4">
              <div className="space-y-2">
                <Label>Lugar</Label>
                <Input
                  value={data.lugar}
                  onChange={e =>
                    setData(prev => ({ ...prev, lugar: e.target.value }))
                  }
                />
              </div>
              <div className="space-y-2">
                <Label>Fecha</Label>
                <Input
                  value={data.fecha}
                  onChange={e =>
                    setData(prev => ({ ...prev, fecha: e.target.value }))
                  }
                />
              </div>
            </div>

            {/* Institución a la que deriva */}
            <div className="space-y-4 rounded-md border p-4">
              <h3 className="font-semibold">Institución a la que deriva</h3>
              <div className="grid grid-cols-2 gap-4">
                {[
                  { key: "dna", label: "DNA" },
                  { key: "slim", label: "SLIM" },
                  { key: "ministerioPublico", label: "Ministerio Público" },
                  { key: "centroSalud", label: "Centro de Salud" },
                  {
                    key: "direccionDistrital",
                    label: "Dirección Distrital Educativa",
                  },
                ].map(item => (
                  <div key={item.key} className="flex items-center space-x-2">
                    <Checkbox
                      checked={
                        data.institucionDeriva[
                          item.key as keyof typeof data.institucionDeriva
                        ] as boolean
                      }
                      onCheckedChange={c =>
                        setData(prev => ({
                          ...prev,
                          institucionDeriva: {
                            ...prev.institucionDeriva,
                            [item.key]: c,
                          },
                        }))
                      }
                    />
                    <Label>{item.label}</Label>
                  </div>
                ))}
                <div className="col-span-2 flex items-center space-x-2">
                  <Checkbox
                    checked={data.institucionDeriva.otra}
                    onCheckedChange={c =>
                      setData(prev => ({
                        ...prev,
                        institucionDeriva: {
                          ...prev.institucionDeriva,
                          otra: c as boolean,
                        },
                      }))
                    }
                  />
                  <Label>Otra:</Label>
                  <Input
                    className="h-8"
                    value={data.institucionDeriva.otraDescripcion || ""}
                    onChange={e =>
                      setData(prev => ({
                        ...prev,
                        institucionDeriva: {
                          ...prev.institucionDeriva,
                          otraDescripcion: e.target.value,
                        },
                      }))
                    }
                    disabled={!data.institucionDeriva.otra}
                  />
                </div>
              </div>
            </div>

            {/* Datos Institucionales */}
            <div className="space-y-4 rounded-md border p-4">
              <h3 className="rounded bg-blue-100 dark:bg-blue-900/50 p-2 font-semibold text-foreground">
                DATOS INSTITUCIONALES
              </h3>
              <div className="grid grid-cols-2 gap-4">
                <div className="col-span-2 space-y-2">
                  <Label>Nombre de la Unidad Educativa</Label>
                  <Input
                    value={data.datosInstitucionales.unidadEducativa}
                    onChange={e =>
                      updateField(
                        "datosInstitucionales",
                        "unidadEducativa",
                        e.target.value
                      )
                    }
                  />
                </div>
                <div className="space-y-2">
                  <Label>Dirección</Label>
                  <Input
                    value={data.datosInstitucionales.direccion}
                    onChange={e =>
                      updateField(
                        "datosInstitucionales",
                        "direccion",
                        e.target.value
                      )
                    }
                  />
                </div>
                <div className="space-y-2">
                  <Label>Teléfono</Label>
                  <Input
                    value={data.datosInstitucionales.telefono}
                    onChange={e =>
                      updateField(
                        "datosInstitucionales",
                        "telefono",
                        e.target.value
                      )
                    }
                  />
                </div>
                <div className="space-y-2">
                  <Label>Persona que deriva</Label>
                  <Input
                    value={data.datosInstitucionales.personaDeriva}
                    onChange={e =>
                      updateField(
                        "datosInstitucionales",
                        "personaDeriva",
                        e.target.value
                      )
                    }
                  />
                </div>
                <div className="space-y-2">
                  <Label>Cargo</Label>
                  <Input
                    value={data.datosInstitucionales.cargo}
                    onChange={e =>
                      updateField(
                        "datosInstitucionales",
                        "cargo",
                        e.target.value
                      )
                    }
                  />
                </div>
              </div>
            </div>

            {/* Datos Persona Derivada */}
            <div className="space-y-4 rounded-md border p-4">
              <h3 className="rounded bg-blue-100 dark:bg-blue-900/50 p-2 font-semibold text-foreground">
                DATOS DE LA PERSONA DERIVADA
              </h3>
              <div className="grid grid-cols-2 gap-4">
                <div className="col-span-2 space-y-2">
                  <Label>Nombres y Apellidos</Label>
                  <Input
                    value={data.datosPersonaDerivada.nombresApellidos}
                    onChange={e =>
                      updateField(
                        "datosPersonaDerivada",
                        "nombresApellidos",
                        e.target.value
                      )
                    }
                  />
                </div>
                <div className="space-y-2">
                  <Label>Edad</Label>
                  <Input
                    value={data.datosPersonaDerivada.edad}
                    onChange={e =>
                      updateField(
                        "datosPersonaDerivada",
                        "edad",
                        e.target.value
                      )
                    }
                  />
                </div>
                <div className="space-y-2">
                  <Label>Grado</Label>
                  <Input
                    value={data.datosPersonaDerivada.gradoEscolaridad}
                    onChange={e =>
                      updateField(
                        "datosPersonaDerivada",
                        "gradoEscolaridad",
                        e.target.value
                      )
                    }
                  />
                </div>
                <div className="space-y-2">
                  <Label>Fecha Nacimiento</Label>
                  <Input
                    value={data.datosPersonaDerivada.fechaNacimiento}
                    onChange={e =>
                      updateField(
                        "datosPersonaDerivada",
                        "fechaNacimiento",
                        e.target.value
                      )
                    }
                  />
                </div>
                <div className="space-y-2">
                  <Label>Sexo</Label>
                  <Input
                    value={data.datosPersonaDerivada.sexo}
                    onChange={e =>
                      updateField(
                        "datosPersonaDerivada",
                        "sexo",
                        e.target.value
                      )
                    }
                  />
                </div>
                <div className="col-span-2 space-y-2">
                  <Label>Dirección Domicilio</Label>
                  <Input
                    value={data.datosPersonaDerivada.direccionDomicilio}
                    onChange={e =>
                      updateField(
                        "datosPersonaDerivada",
                        "direccionDomicilio",
                        e.target.value
                      )
                    }
                  />
                </div>
                <div className="space-y-2">
                  <Label>Nombre Madre</Label>
                  <Input
                    value={data.datosPersonaDerivada.nombreMadre}
                    onChange={e =>
                      updateField(
                        "datosPersonaDerivada",
                        "nombreMadre",
                        e.target.value
                      )
                    }
                  />
                </div>
                <div className="space-y-2">
                  <Label>Nombre Padre</Label>
                  <Input
                    value={data.datosPersonaDerivada.nombrePadre}
                    onChange={e =>
                      updateField(
                        "datosPersonaDerivada",
                        "nombrePadre",
                        e.target.value
                      )
                    }
                  />
                </div>
              </div>
            </div>

            {/* Valoración del Caso */}
            <div className="space-y-4 rounded-md border p-4">
              <h3 className="rounded bg-blue-100 dark:bg-blue-900/50 p-2 font-semibold text-foreground">
                VALORACIÓN DEL CASO
              </h3>
              <div className="space-y-2">
                <Label>Motivo de la Referencia</Label>
                <Textarea
                  value={data.valoracionCaso.motivoReferencia}
                  onChange={e =>
                    updateField(
                      "valoracionCaso",
                      "motivoReferencia",
                      e.target.value
                    )
                  }
                />
              </div>

              <div className="space-y-2">
                <Label>Tipo de Violencia</Label>
                <div className="flex space-x-4">
                  <div className="flex items-center space-x-2">
                    <Checkbox
                      checked={data.valoracionCaso.tipoViolencia.fisica}
                      onCheckedChange={c =>
                        setData(prev => ({
                          ...prev,
                          valoracionCaso: {
                            ...prev.valoracionCaso,
                            tipoViolencia: {
                              ...prev.valoracionCaso.tipoViolencia,
                              fisica: c as boolean,
                            },
                          },
                        }))
                      }
                    />
                    <Label>Física</Label>
                  </div>
                  <div className="flex items-center space-x-2">
                    <Checkbox
                      checked={data.valoracionCaso.tipoViolencia.psicologica}
                      onCheckedChange={c =>
                        setData(prev => ({
                          ...prev,
                          valoracionCaso: {
                            ...prev.valoracionCaso,
                            tipoViolencia: {
                              ...prev.valoracionCaso.tipoViolencia,
                              psicologica: c as boolean,
                            },
                          },
                        }))
                      }
                    />
                    <Label>Psicológica</Label>
                  </div>
                  <div className="flex items-center space-x-2">
                    <Checkbox
                      checked={data.valoracionCaso.tipoViolencia.sexual}
                      onCheckedChange={c =>
                        setData(prev => ({
                          ...prev,
                          valoracionCaso: {
                            ...prev.valoracionCaso,
                            tipoViolencia: {
                              ...prev.valoracionCaso.tipoViolencia,
                              sexual: c as boolean,
                            },
                          },
                        }))
                      }
                    />
                    <Label>Sexual</Label>
                  </div>
                </div>
              </div>

              <div className="space-y-2">
                <Label>Ámbito</Label>
                <div className="flex space-x-4">
                  <div className="flex items-center space-x-2">
                    <Checkbox
                      checked={data.valoracionCaso.ambitoViolencia.familia}
                      onCheckedChange={c =>
                        setData(prev => ({
                          ...prev,
                          valoracionCaso: {
                            ...prev.valoracionCaso,
                            ambitoViolencia: {
                              ...prev.valoracionCaso.ambitoViolencia,
                              familia: c as boolean,
                            },
                          },
                        }))
                      }
                    />
                    <Label>Familia</Label>
                  </div>
                  <div className="flex items-center space-x-2">
                    <Checkbox
                      checked={
                        data.valoracionCaso.ambitoViolencia.unidadEducativa
                      }
                      onCheckedChange={c =>
                        setData(prev => ({
                          ...prev,
                          valoracionCaso: {
                            ...prev.valoracionCaso,
                            ambitoViolencia: {
                              ...prev.valoracionCaso.ambitoViolencia,
                              unidadEducativa: c as boolean,
                            },
                          },
                        }))
                      }
                    />
                    <Label>Unidad Educativa</Label>
                  </div>
                  <div className="flex items-center space-x-2">
                    <Checkbox
                      checked={
                        data.valoracionCaso.ambitoViolencia.centroEspecial
                      }
                      onCheckedChange={c =>
                        setData(prev => ({
                          ...prev,
                          valoracionCaso: {
                            ...prev.valoracionCaso,
                            ambitoViolencia: {
                              ...prev.valoracionCaso.ambitoViolencia,
                              centroEspecial: c as boolean,
                            },
                          },
                        }))
                      }
                    />
                    <Label>Centro Especial</Label>
                  </div>
                </div>
              </div>

              <div className="space-y-2">
                <Label>Referencias del caso</Label>
                <Textarea
                  value={data.valoracionCaso.referenciasCaso}
                  onChange={e =>
                    updateField(
                      "valoracionCaso",
                      "referenciasCaso",
                      e.target.value
                    )
                  }
                />
              </div>
            </div>

            {/* Seguimiento */}
            <div className="space-y-4 rounded-md border p-4">
              <h3 className="rounded bg-blue-100 dark:bg-blue-900/50 p-2 font-semibold text-foreground">
                SEGUIMIENTO (CONTRAREFERENCIA)
              </h3>
              <div className="space-y-2">
                <Label>Fecha Emisión Contrarreferencia</Label>
                <Input
                  value={data.seguimiento.fechaContrareferencia}
                  onChange={e =>
                    updateField(
                      "seguimiento",
                      "fechaContrareferencia",
                      e.target.value
                    )
                  }
                />
              </div>
              <div className="space-y-2">
                <Label>Acciones Realizadas</Label>
                <Textarea
                  value={data.seguimiento.accionesRealizadas}
                  onChange={e =>
                    updateField(
                      "seguimiento",
                      "accionesRealizadas",
                      e.target.value
                    )
                  }
                />
              </div>
              <div className="space-y-2">
                <Label>Acciones Recomendadas</Label>
                {data.seguimiento.accionesRecomendadas.map((accion, index) => (
                  <div key={index} className="flex items-center space-x-2">
                    <span className="w-4">{index + 1}.</span>
                    <Input
                      value={accion}
                      onChange={e => {
                        const newAcciones = [
                          ...data.seguimiento.accionesRecomendadas,
                        ];
                        newAcciones[index] = e.target.value;
                        setData(prev => ({
                          ...prev,
                          seguimiento: {
                            ...prev.seguimiento,
                            accionesRecomendadas: newAcciones,
                          },
                        }));
                      }}
                    />
                  </div>
                ))}
              </div>
            </div>
          </div>
        </div>

        <DialogFooter className="flex-shrink-0">
          <Button variant="outline" onClick={() => onOpenChange(false)}>
            Cancelar
          </Button>

          <PDFDownloadLink
            document={<ActaPdf data={data} />}
            fileName={`acta_derivacion_${data.datosPersonaDerivada.nombresApellidos || "caso"}.pdf`}
          >
            {({ loading }: { loading: boolean }) => (
              <Button disabled={loading}>
                {loading ? (
                  <>
                    <Loader2 className="mr-2 h-4 w-4 animate-spin" />
                    Generando...
                  </>
                ) : (
                  <>
                    <FileDown className="mr-2 h-4 w-4" />
                    Descargar PDF
                  </>
                )}
              </Button>
            )}
          </PDFDownloadLink>
        </DialogFooter>
      </DialogContent>
    </Dialog>
  );
}
