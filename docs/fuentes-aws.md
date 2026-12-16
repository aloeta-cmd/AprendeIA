# Fuentes del curso «AWS en la nube»

Consultadas el 15 de diciembre de 2026, en documentación y listas de precios oficiales. **Los precios y las condiciones cambian**: al revisarlos, actualiza `src/aws/prices.js` (y su `PRICE_DATE`), el aviso de `course.json` y los textos que los citan.

## Precios

Región us-east-2 (Ohio), bajo demanda, en dólares y sin impuestos. Salen de las listas públicas de AWS: `https://pricing.us-east-1.amazonaws.com/offers/v1.0/aws/<Servicio>/current/us-east-2/index.json`, publicadas entre el 10 y el 15 de diciembre de 2026. Un mes son 730 horas.

| Concepto                                     | Precio                                                                          | Página                                                      |
| -------------------------------------------- | ------------------------------------------------------------------------------- | ----------------------------------------------------------- |
| Fargate, Linux/x86                           | 0,04048 $ por vCPU y hora; 0,004445 $ por GB y hora                             | [Fargate](https://aws.amazon.com/fargate/pricing/)          |
| Clúster de EKS                               | 0,10 $ por hora; 0,60 $ en soporte extendido                                    | [EKS](https://aws.amazon.com/eks/pricing/)                  |
| NAT gateway                                  | 0,045 $ por hora y 0,045 $ por GB                                               | [VPC](https://aws.amazon.com/vpc/pricing/)                  |
| IPv4 pública                                 | 0,005 $ por hora, en uso o no                                                   | [VPC](https://aws.amazon.com/vpc/pricing/)                  |
| Application Load Balancer                    | 0,0225 $ por hora, más LCU (no incluidas en las cuentas)                        | [ELB](https://aws.amazon.com/elasticloadbalancing/pricing/) |
| EC2 con Linux                                | t3.micro 0,0104 $; t3.medium 0,0416 $ por hora                                  | [EC2](https://aws.amazon.com/ec2/pricing/on-demand/)        |
| Disco gp3                                    | 0,08 $ por GB y mes                                                             | [EBS](https://aws.amazon.com/ebs/pricing/)                  |
| ECR                                          | 0,10 $ por GB y mes                                                             | [ECR](https://aws.amazon.com/ecr/pricing/)                  |
| S3 Standard                                  | 0,023 $ por GB y mes (primeros 50 TB)                                           | [S3](https://aws.amazon.com/s3/pricing/)                    |
| Lambda, x86                                  | 0,20 $ por millón de peticiones; 0,0000166667 $ por GB-segundo                  | [Lambda](https://aws.amazon.com/lambda/pricing/)            |
| Bedrock, perfil global, por millón de tokens | Nova 2 Lite 0,30/2,50 $; Claude Haiku 5.5 0,10/0,50 $; Claude Sonnet 5.5 2/10 $ | [Bedrock](https://aws.amazon.com/bedrock/pricing/)          |

Supuestos de la calculadora (`bill`): cada nodo de EKS lleva 20 GB de gp3; cada NAT, una IPv4 pública; un balanceador público, dos. No suma transferencia de datos, LCU ni impuestos.

## Datos que más cambian

| Dato                                                                                                        | Fuente                                                                                                                                                                |
| ----------------------------------------------------------------------------------------------------------- | --------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| Plan gratuito: 100 $ + hasta 100 $, 6 meses o hasta gastar los créditos, 90 días para pasar al plan de pago | [Preguntas frecuentes](https://aws.amazon.com/free/free-tier-faqs/) y [planes](https://docs.aws.amazon.com/awsaccountbilling/latest/aboutv2/free-tier-plans.html)     |
| `aws login`: credenciales temporales, hasta 12 horas                                                        | [AWS CLI](https://docs.aws.amazon.com/cli/latest/userguide/cli-configure-sign-in.html)                                                                                |
| OIDC desde GitHub: `sub` con identificadores en los repositorios creados después del 15 de julio de 2026    | [GitHub Docs](https://docs.github.com/en/actions/reference/security/oidc) y [IAM](https://docs.aws.amazon.com/IAM/latest/UserGuide/id_roles_create_for-idp_oidc.html) |
| Lambda: 30 minutos por ejecución, de 128 a 10.240 MB                                                        | [Cuotas de Lambda](https://docs.aws.amazon.com/lambda/latest/dg/gettingstarted-limits.html)                                                                           |
| EKS: 14 meses de soporte estándar por versión                                                               | [Versiones de Kubernetes](https://docs.aws.amazon.com/eks/latest/userguide/kubernetes-versions.html)                                                                  |
| Bedrock Agents pasa a «Agents Classic», cerrado a clientes nuevos desde el 30 de julio de 2026              | [Bedrock](https://docs.aws.amazon.com/bedrock/latest/userguide/agents-classic-maintenance-mode.html)                                                                  |
| Backend S3 de Terraform con `use_lockfile`; el bloqueo con DynamoDB, en retirada                            | [Terraform](https://developer.hashicorp.com/terraform/language/backend/s3)                                                                                            |
| Budgets: datos hasta 3 veces al día; filtro por tipo de cargo para excluir créditos                         | [Budgets](https://docs.aws.amazon.com/cost-management/latest/userguide/budgets-create-filters.html)                                                                   |

AWS da dos plazos distintos para la caducidad de los créditos (6 y 12 meses, según la página). El curso no afirma ninguno: remite a la página de facturación de cada cuenta.

## Conceptos

- [Responsabilidad compartida](https://aws.amazon.com/compliance/shared-responsibility-model/) y [cómo evalúa IAM las políticas](https://docs.aws.amazon.com/IAM/latest/UserGuide/reference_policies_evaluation-logic_policy-eval-denyallow.html)
- Red: [internet gateway](https://docs.aws.amazon.com/vpc/latest/userguide/VPC_Internet_Gateway.html), [NAT gateway](https://docs.aws.amazon.com/vpc/latest/userguide/nat-gateway-scenarios.html), [network ACL](https://docs.aws.amazon.com/vpc/latest/userguide/vpc-network-acls.html) y [ALB](https://docs.aws.amazon.com/elasticloadbalancing/latest/application/application-load-balancers.html)
- Datos: [durabilidad de S3](https://docs.aws.amazon.com/AmazonS3/latest/userguide/DataDurability.html)
- Contenedores: [subir una imagen a ECR](https://docs.aws.amazon.com/AmazonECR/latest/userguide/docker-push-ecr-image.html), [ciclo de vida](https://docs.aws.amazon.com/AmazonECR/latest/userguide/LifecyclePolicies.html), [ECS](https://docs.aws.amazon.com/AmazonECS/latest/developerguide/Welcome.html), [red de las tareas de Fargate](https://docs.aws.amazon.com/AmazonECS/latest/developerguide/fargate-task-networking.html), [conceptos de Kubernetes en EKS](https://docs.aws.amazon.com/eks/latest/userguide/kubernetes-concepts.html), [HPA](https://docs.aws.amazon.com/eks/latest/userguide/horizontal-pod-autoscaler.html) y [cómo elegir servicio](https://docs.aws.amazon.com/decision-guides/latest/containers-on-aws-how-to-choose/choosing-aws-container-service.html)
- Terraform: [plan](https://developer.hashicorp.com/terraform/cli/commands/plan) y [datos sensibles en el estado](https://developer.hashicorp.com/terraform/language/manage-sensitive-data)
- IA: [Knowledge Bases](https://docs.aws.amazon.com/bedrock/latest/userguide/kb-how-it-works.html), [guardrails](https://docs.aws.amazon.com/bedrock/latest/userguide/guardrails-components.html), [Nova 2 Lite](https://docs.aws.amazon.com/bedrock/latest/userguide/model-card-amazon-nova-2-lite.html) y [AI-DLC](https://aws.amazon.com/blogs/devops/ai-driven-development-life-cycle/)
- [Etiquetas de costos](https://docs.aws.amazon.com/awsaccountbilling/latest/aboutv2/activating-tags.html) y [Well-Architected](https://aws.amazon.com/architecture/well-architected/)

Amazon Web Services, AWS y los nombres de sus servicios son marcas de Amazon. Terraform es una marca de HashiCorp y Kubernetes, de The Linux Foundation. Se nombran solo con fines educativos: el curso no está afiliado y no usa sus logotipos ni sus iconos. Todos los iconos y diagramas son propios (`src/aws/icons.jsx`). Las cuentas, nombres y direcciones de los ejemplos son inventados.
