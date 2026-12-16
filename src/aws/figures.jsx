// Diagramas propios de las explicaciones. Son HTML: el texto se lee, se amplía y cambia de tema como el resto.
import { Tile } from './icons.jsx';

const Fig = ({ cap, children }) => (
  <div class="aw-fig">
    {children}
    {cap && <p class="cap">{cap}</p>}
  </div>
);
const Node = ({ i, t, s, hue }) => (
  <div class="aw-node">
    <Tile name={i} hue={hue} />
    <b>
      {t}
      {s && <small>{s}</small>}
    </b>
  </div>
);
/** Pasos unidos por flechas: [icono, título, detalle]. Hasta tres van en fila; con más, en vertical para no partir palabras. */
const Flow = ({ items }) =>
  items.length > 3 ? (
    <ol class="aw-steps">
      {items.map(([i, t, s]) => (
        <li>
          <Tile name={i} />
          <span>
            <b>{t}</b> {s && <small>{s}</small>}
          </span>
        </li>
      ))}
    </ol>
  ) : (
    <div class="aw-flow">
      {items.map(([i, t, s], n) => (
        <>
          {n > 0 && (
            <span class="aw-arrow" aria-hidden="true">
              →
            </span>
          )}
          <Node i={i} t={t} s={s} />
        </>
      ))}
    </div>
  );
const Box = ({ t, k = '', children }) => (
  <div class={`aw-box ${k}`}>
    {t && <span class="t">{t}</span>}
    {children}
  </div>
);
const Cols = ({ n = 2, children }) => (
  <div class="aw-cols" style={`--n:${n}`}>
    {children}
  </div>
);
const Rows = ({ items }) =>
  items.map(([i, t, s, hue]) => (
    <div class="aw-row">
      <Tile name={i} hue={hue} />
      <span>
        <b>{t}</b>
        <span>{s}</span>
      </span>
    </div>
  ));
const Layers = ({ items }) =>
  items.map(([t, s, k = '']) => (
    <div class={`aw-layer ${k}`}>
      {t}
      <small>{s}</small>
    </div>
  ));

export const FIGURES = {
  'aws-region': () => (
    <Fig cap="Si falla una zona, las otras siguen en marcha.">
      <Box t="Región us-east-2 (Ohio)" k="a">
        <Cols n={3}>
          {['a', 'b', 'c'].map((z) => (
            <Box>
              <Node i="building" t={`Zona ${z}`} s={`us-east-2${z}`} />
            </Box>
          ))}
        </Cols>
      </Box>
    </Fig>
  ),
  'aws-shared': () => (
    <Fig cap="Ejemplo con EC2. En S3 o Lambda, AWS se encarga de más capas.">
      <div class="aw-who">
        {[
          ['Tus datos', 1],
          ['Permisos de IAM', 1],
          ['Tu aplicación', 1],
          ['Sistema operativo y parches', 1],
          ['Virtualización', 0],
          ['Servidores y red', 0],
          ['Edificios', 0],
        ].map(([t, you]) => (
          <>
            <span>{t}</span>
            <b class={you ? 'you' : ''}>{you ? 'Tú' : 'AWS'}</b>
          </>
        ))}
      </div>
    </Fig>
  ),
  'aws-ways': () => (
    <Fig>
      <Rows
        items={[
          ['eye', 'Consola', 'La web. Para explorar y mirar.'],
          ['play', 'CLI', 'Comandos en la terminal. Para repetir.'],
          ['gear', 'SDK', 'Desde tu código: Python, JavaScript…'],
          ['doc', 'Infraestructura como código', 'Archivos con todo lo que existe.'],
        ]}
      />
    </Fig>
  ),
  'aws-free': () => (
    <Fig cap="Datos del 15 de diciembre de 2026. Comprueba los actuales en aws.amazon.com/free.">
      <Flow
        items={[
          ['coin', '100 $', 'al crear la cuenta'],
          ['tool', '+ 100 $', 'con actividades'],
          ['clock', '6 meses', 'o hasta gastarlos'],
          ['trash', '90 días', 'para pasar al plan de pago'],
        ]}
      />
    </Fig>
  ),
  'aws-eval': () => (
    <Fig cap="Dentro de una sola cuenta, en su versión sencilla.">
      <Rows
        items={[
          ['shield', '¿Algún Deny encaja?', 'Sí → denegado, pase lo que pase.', 350],
          ['key', '¿Algún Allow encaja?', 'Sí → permitido.', 172],
          ['trash', '¿Nada encaja?', 'Denegado: es el punto de partida.', 215],
        ]}
      />
    </Fig>
  ),
  'aws-role': () => (
    <Fig cap="Las credenciales caducan solas.">
      <Flow
        items={[
          ['user', 'Identidad', 'persona o programa'],
          ['shield', 'STS', 'comprueba la confianza'],
          ['key', 'Credenciales', 'temporales'],
          ['s3', 'Servicio', 'con los permisos del rol'],
        ]}
      />
    </Fig>
  ),
  'aws-oidc': () => (
    <Fig cap="No hay ninguna llave guardada en GitHub.">
      <Flow
        items={[
          ['repo', 'GitHub Actions', 'firma un token'],
          ['shield', 'STS', 'comprueba el repositorio'],
          ['key', 'Rol', 'credenciales temporales'],
          ['ecr', 'ECR', 'push de la imagen'],
        ]}
      />
    </Fig>
  ),
  'aws-vpc': () => (
    <Fig>
      <Flow
        items={[
          ['user', 'Internet'],
          ['igw', 'Internet gateway'],
        ]}
      />
      <Box t="VPC 10.0.0.0/16">
        <Box t="Subred pública · ruta al internet gateway" k="a">
          <Cols>
            <Node i="alb" t="ALB" />
            <Node i="nat" t="NAT gateway" />
          </Cols>
        </Box>
        <Box t="Subred privada · sin ruta directa a internet" k="c">
          <Cols>
            <Node i="fargate" t="Tu aplicación" />
            <Node i="rds" t="Base de datos" />
          </Cols>
        </Box>
      </Box>
    </Fig>
  ),
  'aws-nat': () => (
    <Fig cap="Solo conexiones que empiezan dentro. Desde internet nadie puede empezar una.">
      <Flow
        items={[
          ['fargate', 'App', 'subred privada'],
          ['nat', 'NAT', 'subred pública'],
          ['igw', 'Internet gateway', 'borde de la VPC'],
          ['building', 'Internet', 'una API, un paquete'],
        ]}
      />
    </Fig>
  ),
  'aws-firewalls': () => (
    <Fig>
      <Cols>
        <Box t="Security group" k="a">
          En cada recurso
          <br />
          Solo permite
          <br />
          <b>Recuerda</b> la conexión: la respuesta pasa sola
        </Box>
        <Box t="Network ACL" k="b">
          En la subred
          <br />
          Permite y deniega
          <br />
          <b>No recuerda</b>: hay que permitir ida y vuelta
        </Box>
      </Cols>
    </Fig>
  ),
  'aws-alb': () => (
    <Fig cap="Solo recibe tráfico quien pasa la comprobación de salud.">
      <Flow
        items={[
          ['user', 'Visitas'],
          ['alb', 'ALB', 'mira la ruta'],
          ['shield', 'Grupo de destino', '¿están sanos?'],
          ['fargate', 'Tareas', 'en 2 zonas'],
        ]}
      />
    </Fig>
  ),
  'aws-compute': () => (
    <Fig cap="Cuanto más abajo, menos máquinas administras.">
      <Rows
        items={[
          ['ec2', 'EC2', 'Un servidor virtual entero. El sistema es cosa tuya.'],
          ['fargate', 'Contenedores en Fargate', 'Traes la imagen. Sin servidores que cuidar.'],
          ['lambda', 'Lambda', 'Traes una función. Se ejecuta cuando ocurre algo.'],
        ]}
      />
    </Fig>
  ),
  'aws-data': () => (
    <Fig>
      <Rows
        items={[
          ['s3', 'S3', 'Archivos enteros: fotos, copias, registros.'],
          ['dynamodb', 'DynamoDB', 'Fichas que buscas por su clave.'],
          ['rds', 'RDS', 'Tablas relacionadas y consultas SQL.'],
        ]}
      />
    </Fig>
  ),
  'aws-layers': () => (
    <Fig cap="Si cambias una capa, se rehacen ella y todas las que tiene encima.">
      <Layers
        items={[
          ['Tu código', 'cambia a diario', 'hot'],
          ['Dependencias', 'cambian a veces'],
          ['Lista de dependencias', 'cambia a veces'],
          ['Imagen base', 'casi nunca', 'top'],
        ]}
      />
    </Fig>
  ),
  'aws-pipeline': () => (
    <Fig>
      <Flow
        items={[
          ['doc', 'Dockerfile'],
          ['fargate', 'Imagen', 'docker build'],
          ['ecr', 'ECR', 'docker push'],
          ['play', 'En marcha', 'ECS o EKS'],
        ]}
      />
    </Fig>
  ),
  'aws-ecs': () => (
    <Fig>
      <Box t="Clúster de ECS" k="a">
        <Box t="Service · «quiero 3 tareas siempre»">
          <Cols n={3}>
            {[1, 2, 3].map((n) => (
              <Node i="fargate" t={`Tarea ${n}`} />
            ))}
          </Cols>
        </Box>
      </Box>
      <Box t="Task definition · el molde de cada tarea" k="b">
        imagen, CPU, memoria, puertos, variables y roles
      </Box>
    </Fig>
  ),
  'aws-eks': () => (
    <Fig cap="Cada pod lleva uno o varios contenedores.">
      <Box t="Plano de control · lo lleva AWS" k="a">
        guarda el estado que quieres, reparte los pods y vigila
      </Box>
      <Cols>
        {[1, 2].map((n) => (
          <Box t={`Nodo ${n}`} k="c">
            <Cols>
              <Node i="fargate" t="Pod" />
              <Node i="fargate" t="Pod" />
            </Cols>
          </Box>
        ))}
      </Cols>
    </Fig>
  ),
  'aws-k8s': () => (
    <Fig>
      <Flow
        items={[
          ['igw', 'Ingress', 'entrada por ruta'],
          ['alb', 'Service', 'nombre fijo'],
          ['fargate', 'Pods', 'van y vienen'],
        ]}
      />
      <Box t="Deployment" k="a">
        mantiene el número de pods y los cambia poco a poco al actualizar
      </Box>
      <Box t="HPA" k="b">
        sube o baja ese número según la CPU
      </Box>
    </Fig>
  ),
  'aws-tf': () => (
    <Fig cap="El estado es la memoria de Terraform: qué creó y con qué id.">
      <Flow
        items={[
          ['doc', 'Escribir', 'archivos .tf'],
          ['eye', 'plan', 'qué cambiaría'],
          ['play', 'apply', 'lo hace'],
          ['trash', 'destroy', 'lo borra todo'],
        ]}
      />
    </Fig>
  ),
  'aws-converse': () => (
    <Fig>
      <Flow
        items={[
          ['chat', 'Mensajes', 'tu app'],
          ['shield', 'Guardrail', 'opcional'],
          ['brain', 'Modelo', 'en Bedrock'],
          ['doc', 'Respuesta', 'y tokens usados'],
        ]}
      />
    </Fig>
  ),
  'aws-rag': () => (
    <Fig>
      <Box t="Una vez, al preparar los documentos" k="a">
        <Flow
          items={[
            ['doc', 'Archivos'],
            ['ecr', 'Fragmentos'],
            ['dynamodb', 'Vectores'],
          ]}
        />
      </Box>
      <Box t="En cada pregunta" k="c">
        <Flow
          items={[
            ['chat', 'Pregunta'],
            ['search', 'Buscar parecidos'],
            ['brain', 'Responder', 'con citas'],
          ]}
        />
      </Box>
    </Fig>
  ),
  'aws-agent': () => (
    <Fig cap="El modelo pide usar la herramienta. Quien la ejecuta es tu código.">
      <Flow
        items={[
          ['chat', 'Objetivo'],
          ['brain', 'El modelo decide'],
          ['tool', 'Herramienta'],
          ['eye', 'Mira el resultado', 'y repite'],
        ]}
      />
    </Fig>
  ),
  'aws-aidlc': () => (
    <Fig cap="La IA propone y las personas deciden, en cada paso.">
      <Rows
        items={[
          ['chat', 'Inception', 'Qué y por qué: requisitos, historias y unidades de trabajo.', 205],
          ['tool', 'Construction', 'Cómo: diseño, código y pruebas.', 24],
          ['gear', 'Operations', 'En marcha: infraestructura y despliegues.', 172],
        ]}
      />
    </Fig>
  ),
  'aws-budget': () => (
    <Fig cap="Avisa tarde y no apaga nada: los datos se actualizan hasta 3 veces al día.">
      <Flow
        items={[
          ['coin', 'Gasto', 'sin créditos'],
          ['gauge', 'Presupuesto', '10 $ al mes'],
          ['chat', 'Correo', 'al 50, 80 y 100 %'],
          ['trash', 'Tú', 'apagas lo que sobra'],
        ]}
      />
    </Fig>
  ),
  'aws-pillars': () => (
    <Fig>
      <Rows
        items={[
          ['gear', 'Excelencia operativa', 'Operar, vigilar y mejorar.', 205],
          ['shield', 'Seguridad', 'Proteger datos y sistemas.', 345],
          ['building', 'Fiabilidad', 'Funcionar y recuperarse de fallos.', 190],
          ['gauge', 'Eficiencia del rendimiento', 'El recurso adecuado para cada carga.', 24],
          ['coin', 'Optimización de costos', 'No pagar de más.', 42],
          ['leaf', 'Sostenibilidad', 'Menos impacto ambiental.', 172],
        ]}
      />
    </Fig>
  ),
};
