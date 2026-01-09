import React from "react";
import {
  Document,
  Page,
  Text,
  View,
  StyleSheet,
} from "@react-pdf/renderer";

const styles = StyleSheet.create({
  page: {
    padding: 30,
    fontSize: 10,
    fontFamily: "Helvetica",
  },
  table: {
    display: "flex",
    width: "auto",
    borderStyle: "solid",
    borderWidth: 1,
    borderRightWidth: 0,
    borderBottomWidth: 0,
    marginBottom: 10,
  },
  tableRow: {
    margin: "auto",
    flexDirection: "row",
  },
  tableCol: {
    borderStyle: "solid",
    borderWidth: 1,
    borderLeftWidth: 0,
    borderTopWidth: 0,
    padding: 3,
  },
  headerSection: {
    backgroundColor: "#1e5f99", // Blue color from image
    color: "white",
    padding: 2,
    textAlign: "center",
    fontWeight: "bold",
    borderStyle: "solid",
    borderWidth: 1,
    borderLeftWidth: 0,
    borderTopWidth: 0,
  },
  label: {
    fontSize: 8,
    marginBottom: 2,
    color: "#333",
  },
  value: {
    fontSize: 10,
  },
  checkbox: {
    width: 10,
    height: 10,
    borderWidth: 1,
    borderColor: "black",
    marginRight: 5,
    marginLeft: 5,
  },
  checked: {
    backgroundColor: "black",
  },
  row: {
    flexDirection: "row",
    alignItems: "center",
  },
  sectionTitle: {
    fontSize: 10,
    fontWeight: "bold",
    textAlign: "center",
    backgroundColor: "#1e5f99",
    color: "white",
    padding: 4,
    marginBottom: 0,
  },
  signatureBox: {
    marginTop: 30,
    borderTopWidth: 1,
    width: "40%",
    textAlign: "center",
    paddingTop: 5,
  },
});

export interface ActaData {
  lugar: string;
  fecha: string;
  institucionDeriva: {
    dna: boolean;
    slim: boolean;
    ministerioPublico: boolean;
    centroSalud: boolean;
    direccionDistrital: boolean;
    otra: boolean;
    otraDescripcion?: string;
  };
  datosInstitucionales: {
    unidadEducativa: string;
    direccion: string;
    telefono: string;
    personaDeriva: string;
    cargo: string;
  };
  datosPersonaDerivada: {
    nombresApellidos: string;
    edad: string;
    gradoEscolaridad: string;
    fechaNacimiento: string;
    sexo: string;
    direccionDomicilio: string;
    telefono: string;
    nombreMadre: string;
    nombrePadre: string;
  };
  valoracionCaso: {
    motivoReferencia: string;
    tipoViolencia: {
      fisica: boolean;
      psicologica: boolean;
      sexual: boolean;
    };
    ambitoViolencia: {
      familia: boolean;
      unidadEducativa: boolean;
      centroEspecial: boolean;
    };
    referenciasCaso: string;
  };
  seguimiento: {
    fechaContrareferencia: string;
    accionesRealizadas: string;
    accionesRecomendadas: string[];
  };
}

interface ActaPdfProps {
  data: ActaData;
}

const Checkbox = ({ checked }: { checked: boolean }) => (
  <View style={[styles.checkbox, checked ? styles.checked : {}]} />
);

export const ActaPdf: React.FC<ActaPdfProps> = ({ data }) => (
  <Document>
    <Page size="A4" style={styles.page}>
      {/* Header: Lugar y Fecha */}
      <View style={[styles.table, { marginBottom: 0 }]}>
        <View style={styles.tableRow}>
          <View style={[styles.tableCol, { width: "70%" }]}>
            <Text>Lugar: {data.lugar}</Text>
          </View>
          <View style={[styles.tableCol, { width: "30%" }]}>
            <Text>Fecha: {data.fecha}</Text>
          </View>
        </View>
      </View>

      {/* Institución a la que deriva */}
      <View style={[styles.table, { borderTopWidth: 0 }]}>
        <View style={styles.tableRow}>
          <View style={[styles.tableCol, { width: "30%" }]}>
            <Text>Institución a la que deriva</Text>
          </View>
          <View style={[styles.tableCol, { width: "70%", padding: 0 }]}>
            <View
              style={{
                flexDirection: "row",
                borderBottomWidth: 1,
                borderColor: "#000",
              }}
            >
              <View style={{ width: "30%", padding: 2, borderRightWidth: 1 }}>
                <Text>DNA:</Text>
              </View>
              <View style={{ width: "70%", padding: 2 }}>
                <Text>{data.institucionDeriva.dna ? "X" : ""}</Text>
              </View>
            </View>
            <View
              style={{
                flexDirection: "row",
                borderBottomWidth: 1,
                borderColor: "#000",
              }}
            >
              <View style={{ width: "30%", padding: 2, borderRightWidth: 1 }}>
                <Text>SLIM:</Text>
              </View>
              <View style={{ width: "70%", padding: 2 }}>
                <Text>{data.institucionDeriva.slim ? "X" : ""}</Text>
              </View>
            </View>
            <View
              style={{
                flexDirection: "row",
                borderBottomWidth: 1,
                borderColor: "#000",
              }}
            >
              <View style={{ width: "30%", padding: 2, borderRightWidth: 1 }}>
                <Text>Ministerio Público:</Text>
              </View>
              <View style={{ width: "70%", padding: 2 }}>
                <Text>
                  {data.institucionDeriva.ministerioPublico ? "X" : ""}
                </Text>
              </View>
            </View>
            <View
              style={{
                flexDirection: "row",
                borderBottomWidth: 1,
                borderColor: "#000",
              }}
            >
              <View style={{ width: "30%", padding: 2, borderRightWidth: 1 }}>
                <Text>Centro de Salud:</Text>
              </View>
              <View style={{ width: "70%", padding: 2 }}>
                <Text>{data.institucionDeriva.centroSalud ? "X" : ""}</Text>
              </View>
            </View>
            <View
              style={{
                flexDirection: "row",
                borderBottomWidth: 1,
                borderColor: "#000",
              }}
            >
              <View style={{ width: "30%", padding: 2, borderRightWidth: 1 }}>
                <Text>Dirección Distrital Educativa:</Text>
              </View>
              <View style={{ width: "70%", padding: 2 }}>
                <Text>
                  {data.institucionDeriva.direccionDistrital ? "X" : ""}
                </Text>
              </View>
            </View>
            <View style={{ flexDirection: "row" }}>
              <View style={{ width: "30%", padding: 2, borderRightWidth: 1 }}>
                <Text>Otra:</Text>
              </View>
              <View style={{ width: "70%", padding: 2 }}>
                <Text>
                  {data.institucionDeriva.otra
                    ? data.institucionDeriva.otraDescripcion || "X"
                    : ""}
                </Text>
              </View>
            </View>
          </View>
        </View>
      </View>

      {/* DATOS INSTITUCIONALES */}
      <View style={styles.sectionTitle}>
        <Text>DATOS INSTITUCIONALES</Text>
      </View>
      <View style={styles.table}>
        <View style={styles.tableRow}>
          <View style={[styles.tableCol, { width: "100%" }]}>
            <Text style={styles.label}>
              Nombre de la Unidad Educativa o Centro de Educación Especial:
            </Text>
            <Text style={styles.value}>
              {data.datosInstitucionales.unidadEducativa}
            </Text>
          </View>
        </View>
        <View style={styles.tableRow}>
          <View style={[styles.tableCol, { width: "60%" }]}>
            <Text style={styles.label}>Dirección:</Text>
            <Text style={styles.value}>
              {data.datosInstitucionales.direccion}
            </Text>
          </View>
          <View style={[styles.tableCol, { width: "40%" }]}>
            <Text style={styles.label}>Nº Telefónico:</Text>
            <Text style={styles.value}>
              {data.datosInstitucionales.telefono}
            </Text>
          </View>
        </View>
        <View style={styles.tableRow}>
          <View style={[styles.tableCol, { width: "100%" }]}>
            <Text style={styles.label}>
              Datos Personales de la persona que deriva:
            </Text>
            <Text style={styles.value}>
              {data.datosInstitucionales.personaDeriva}
            </Text>
          </View>
        </View>
        <View style={styles.tableRow}>
          <View style={[styles.tableCol, { width: "100%" }]}>
            <Text style={styles.label}>Cargo que ocupa:</Text>
            <Text style={styles.value}>{data.datosInstitucionales.cargo}</Text>
          </View>
        </View>
      </View>

      {/* DATOS GENERALES DE LA PERSONA DERIVADA */}
      <View style={styles.sectionTitle}>
        <Text>DATOS GENERALES DE LA PERSONA DERIVADA (REFERIDA)</Text>
      </View>
      <View style={styles.table}>
        <View style={styles.tableRow}>
          <View style={[styles.tableCol, { width: "100%" }]}>
            <Text style={styles.label}>Nombres y Apellidos:</Text>
            <Text style={styles.value}>
              {data.datosPersonaDerivada.nombresApellidos}
            </Text>
          </View>
        </View>
        <View style={styles.tableRow}>
          <View style={[styles.tableCol, { width: "15%" }]}>
            <Text style={styles.label}>Edad:</Text>
            <Text style={styles.value}>{data.datosPersonaDerivada.edad}</Text>
          </View>
          <View style={[styles.tableCol, { width: "35%" }]}>
            <Text style={styles.label}>Grado de escolaridad:</Text>
            <Text style={styles.value}>
              {data.datosPersonaDerivada.gradoEscolaridad}
            </Text>
          </View>
          <View style={[styles.tableCol, { width: "35%" }]}>
            <Text style={styles.label}>Fecha de nacimiento:</Text>
            <Text style={styles.value}>
              {data.datosPersonaDerivada.fechaNacimiento}
            </Text>
          </View>
          <View style={[styles.tableCol, { width: "15%" }]}>
            <Text style={styles.label}>Sexo:</Text>
            <Text style={styles.value}>{data.datosPersonaDerivada.sexo}</Text>
          </View>
        </View>
        <View style={styles.tableRow}>
          <View style={[styles.tableCol, { width: "60%" }]}>
            <Text style={styles.label}>Dirección del domicilio:</Text>
            <Text style={styles.value}>
              {data.datosPersonaDerivada.direccionDomicilio}
            </Text>
          </View>
          <View style={[styles.tableCol, { width: "40%" }]}>
            <Text style={styles.label}>Nº Telefónico:</Text>
            <Text style={styles.value}>
              {data.datosPersonaDerivada.telefono}
            </Text>
          </View>
        </View>
        <View style={styles.tableRow}>
          <View style={[styles.tableCol, { width: "50%" }]}>
            <Text style={styles.label}>Nombre de la Madre:</Text>
            <Text style={styles.value}>
              {data.datosPersonaDerivada.nombreMadre}
            </Text>
          </View>
          <View style={[styles.tableCol, { width: "50%" }]}>
            <Text style={styles.label}>Nombre del padre:</Text>
            <Text style={styles.value}>
              {data.datosPersonaDerivada.nombrePadre}
            </Text>
          </View>
        </View>
      </View>

      {/* VALORACIÓN DEL CASO */}
      <View style={styles.sectionTitle}>
        <Text>VALORACIÓN DEL CASO</Text>
      </View>
      <View style={styles.table}>
        <View style={styles.tableRow}>
          <View style={[styles.tableCol, { width: "100%", minHeight: 40 }]}>
            <Text style={styles.label}>Motivo de la Referencia:</Text>
            <Text style={styles.value}>
              {data.valoracionCaso.motivoReferencia}
            </Text>
          </View>
        </View>
        <View style={styles.tableRow}>
          <View style={[styles.tableCol, { width: "100%" }]}>
            <Text style={styles.label}>Tipo de violencia identificada:</Text>
            <View
              style={[
                styles.row,
                { justifyContent: "space-around", marginTop: 5 },
              ]}
            >
              <View style={styles.row}>
                <Text>Violencia física</Text>
                <Checkbox checked={data.valoracionCaso.tipoViolencia.fisica} />
              </View>
              <View style={styles.row}>
                <Text>Violencia Psicológica</Text>
                <Checkbox
                  checked={data.valoracionCaso.tipoViolencia.psicologica}
                />
              </View>
              <View style={styles.row}>
                <Text>Violencia Sexual</Text>
                <Checkbox checked={data.valoracionCaso.tipoViolencia.sexual} />
              </View>
            </View>
          </View>
        </View>
        <View style={styles.tableRow}>
          <View style={[styles.tableCol, { width: "100%" }]}>
            <Text style={styles.label}>Ámbito de la Violencia:</Text>
            <View
              style={[
                styles.row,
                { justifyContent: "space-around", marginTop: 5 },
              ]}
            >
              <View style={styles.row}>
                <Text>Familia</Text>
                <Checkbox
                  checked={data.valoracionCaso.ambitoViolencia.familia}
                />
              </View>
              <View style={styles.row}>
                <Text>Unidad Educativa</Text>
                <Checkbox
                  checked={data.valoracionCaso.ambitoViolencia.unidadEducativa}
                />
              </View>
              <View style={styles.row}>
                <Text>Centro de Educación Especial Comunitaria</Text>
                <Checkbox
                  checked={data.valoracionCaso.ambitoViolencia.centroEspecial}
                />
              </View>
            </View>
          </View>
        </View>
        <View style={styles.tableRow}>
          <View style={[styles.tableCol, { width: "100%", minHeight: 40 }]}>
            <Text style={styles.label}>Referencias del caso:</Text>
            <Text style={styles.value}>
              {data.valoracionCaso.referenciasCaso}
            </Text>
          </View>
        </View>

        {/* Firmas */}
        <View
          style={[
            styles.tableRow,
            {
              minHeight: 80,
              alignItems: "flex-end",
              justifyContent: "space-around",
              paddingBottom: 10,
            },
          ]}
        >
          <View style={styles.signatureBox}>
            <Text>Firma de la persona que deriva</Text>
          </View>
          <View style={styles.signatureBox}>
            <Text>Firma de la persona que recepciona la derivación</Text>
          </View>
        </View>
      </View>

      {/* SEGUIMIENTO (CONTRAREFERENCIA) */}
      <View style={styles.sectionTitle}>
        <Text>SEGUIMIENTO (CONTRAREFERENCIA)</Text>
      </View>
      <View style={styles.table}>
        <View style={styles.tableRow}>
          <View style={[styles.tableCol, { width: "100%" }]}>
            <Text style={styles.label}>
              Fecha de la emisión de la contrarreferencia:
            </Text>
            <Text style={styles.value}>
              {data.seguimiento.fechaContrareferencia}
            </Text>
          </View>
        </View>
        <View style={styles.tableRow}>
          <View style={[styles.tableCol, { width: "100%", minHeight: 40 }]}>
            <Text style={styles.label}>
              Acciones que se realizaron y avances:
            </Text>
            <Text style={styles.value}>
              {data.seguimiento.accionesRealizadas}
            </Text>
          </View>
        </View>
        <View style={styles.tableRow}>
          <View style={[styles.tableCol, { width: "100%", minHeight: 60 }]}>
            <Text style={styles.label}>
              Acciones que se recomienda seguir en la Unidad Educativa o Centro
              de Educación Especial:
            </Text>
            {data.seguimiento.accionesRecomendadas.map((accion, index) => (
              <Text key={index} style={styles.value}>
                {index + 1}. {accion}
              </Text>
            ))}
          </View>
        </View>
      </View>
    </Page>
  </Document>
);
