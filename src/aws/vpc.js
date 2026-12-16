// Dónde va cada pieza en un diagrama de red. Las pruebas comparan los ejercicios con esta tabla.
export const ZONES = ['edge', 'public', 'private', 'region'];

/** Zonas válidas de cada recurso en las arquitecturas del curso. */
export const PLACES = {
  igw: ['edge'], // se conecta a la VPC, no vive en una subred
  alb: ['public'], // balanceador de cara a internet
  nat: ['public'], // necesita salir por el internet gateway
  fargate: ['private'],
  ec2: ['private'],
  rds: ['private'],
  s3: ['region'], // servicios regionales: fuera de la VPC
  ecr: ['region'],
  dynamodb: ['region'],
};
