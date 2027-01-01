import type { TechnicalTopic } from '../../../catalogue/types'
import { boardVisual } from '../../../visuals/Board'
import { stackVisual } from '../../../visuals/Stack'

/**
 * Built from docs/source/Security/Security masterclass/Security
 * masterclass.md, Part 10 (cloud and containers: the shared responsibility
 * model, identity comes first, and common AWS mistakes) and its practice
 * questions Q46 and Q47 (ADR-0001). Nothing here may contradict it; new facts
 * go back into the masterclass.
 */

const stack = stackVisual({
  'shared-responsibility': {
    title: 'The shared responsibility model',
    layers: [
      { id: 'provider', name: 'The cloud provider', note: 'the buildings and the hardware', tone: 'muted' },
      { id: 'config', name: 'You: what you configure', note: 'buckets, keys, ports, roles', tone: 'blue', focus: true },
      { id: 'code', name: 'You: the code you run', tone: 'violet' },
    ],
    caption: 'Most cloud breaches come from settings, not clever hacking.',
  },
})

const board = boardVisual({
  'identity-comes-first': {
    title: 'IAM rules',
    items: [
      { id: 'role', name: 'Roles, not access keys', detail: 'short-lived credentials for servers and functions', tone: 'blue', holds: 'R' },
      { id: 'star', name: 'No "Action": "*"', detail: 'nor "Resource": "*"; Access Analyzer can tighten it', tone: 'violet', holds: '*' },
      { id: 'passrole', name: 'Watch iam:PassRole', detail: 'and policy editing: a small role can make itself admin', tone: 'rose', holds: 'P' },
      { id: 'root', name: 'Lock away root', detail: 'a hardware key or passkey; never day to day', tone: 'orange', holds: '#' },
      { id: 'accounts', name: 'Separate accounts', detail: 'for development and production', tone: 'green', holds: '2' },
    ],
    caption: 'A leaked key with admin rights skips every firewall you have.',
  },
  'common-aws-mistakes': {
    title: 'Common AWS mistakes',
    items: [
      { id: 's3', name: 'Public S3 bucket', detail: 'keep Block Public Access on; presigned URLs', mark: 'BLOCK', tone: 'rose' },
      { id: 'db', name: 'Database on the internet', detail: 'a private subnet; only the API’s security group', mark: 'PRIVATE', tone: 'orange' },
      { id: 'ssh', name: 'SSH open to 0.0.0.0/0', detail: 'Session Manager, with no open port', mark: 'NO PORT', tone: 'violet' },
      { id: 'imds', name: 'SSRF reads credentials', detail: 'require IMDSv2, hop limit 1', mark: 'IMDSv2', tone: 'blue' },
      { id: 'trail', name: 'Nobody knows who changed it', detail: 'CloudTrail in every region, in a separate account', mark: 'TRAIL', tone: 'green' },
    ],
    caption: 'Also: GuardDuty and billing alerts, and infrastructure as code scanned with Checkov or Trivy.',
  },
})

export const secCloudIdentity: TechnicalTopic = {
  kind: 'technical',
  id: 'cloud-identity',
  title: 'Cloud Identity and Settings',
  summary: 'Permissions are the perimeter, and settings cause the breaches.',
  steps: [
    {
      id: 'shared-responsibility',
      heading: 'Who secures what',
      explanation:
        'The cloud provider secures the buildings and hardware. **You secure what you configure** and the code you run. This split is the shared responsibility model.\n\nMost cloud breaches come from settings: a public bucket, a key with too much power, or a port left open.',
      illustration: { kind: 'visual', visual: stack },
    },
    {
      id: 'least-privilege-policy',
      heading: 'Least privilege in IAM',
      explanation:
        'In the cloud, permissions are your real perimeter. An invoice service gets read and write on one bucket, not `s3:*` on everything.',
      illustration: {
        kind: 'code',
        language: 'json',
        source: `{
  "Version": "2012-10-17",
  "Statement": [{
    "Effect": "Allow",
    "Action": ["s3:GetObject", "s3:PutObject"],
    "Resource": "arn:aws:s3:::shop-invoices/*"
  }]
}`,
      },
    },
    {
      id: 'identity-comes-first',
      heading: 'Identity comes first',
      explanation:
        'Give servers and functions a **role**, which hands out short-lived credentials, instead of long-lived access keys. Avoid `*` in actions and resources.\n\nWatch `iam:PassRole` and policy-editing rights, lock away the root account, and use separate accounts for development and production.',
      illustration: { kind: 'visual', visual: board },
    },
    {
      id: 'common-aws-mistakes',
      heading: 'Common AWS mistakes',
      explanation:
        'Keep S3’s Block Public Access on. Put the database in a private subnet. Use Session Manager instead of an open SSH port. Require **IMDSv2** with a hop limit of 1, so SSRF can’t read the server’s credentials.\n\nTurn on CloudTrail in every region, stored in a separate account, and GuardDuty and billing alerts for the stolen key that mines cryptocurrency for a week.',
      illustration: { kind: 'visual', visual: board },
    },
  ],
  questions: [
    {
      id: 'sec-cloud-identity-q1',
      prompt: 'What is least privilege in IAM? Give an example.',
      options: [
        'Admin for everyone, audited',
        'Only the actions and resources a job needs: read and write on one bucket, not s3:* on everything',
        'One shared role per team',
        'Read-only for everything',
      ],
      answer: 'Only the actions and resources a job needs: read and write on one bucket, not s3:* on everything',
      explanation: 'IAM Access Analyzer can suggest a tighter policy from real usage.',
      stepId: 'least-privilege-policy',
    },
    {
      id: 'sec-cloud-identity-q2',
      prompt: 'An EC2 app needs S3. How should it get credentials?',
      options: [
        'Access keys in the code',
        'Access keys in environment variables',
        'From an attached IAM role, which gives temporary credentials that rotate by themselves',
        'The root account’s keys',
      ],
      answer: 'From an attached IAM role, which gives temporary credentials that rotate by themselves',
      explanation: 'No access keys in the code or environment.',
      stepId: 'identity-comes-first',
    },
    {
      id: 'sec-cloud-identity-q3',
      prompt: 'Under the shared responsibility model, who secures an S3 bucket’s settings?',
      options: ['AWS', 'You', 'Nobody', 'The bucket’s users'],
      answer: 'You',
      explanation: 'The provider secures the buildings and hardware; you secure what you configure.',
      stepId: 'shared-responsibility',
    },
    {
      id: 'sec-cloud-identity-q4',
      prompt: 'Why watch `iam:PassRole`?',
      options: [
        'It’s expensive',
        'It lets a small role turn itself into an admin',
        'It logs passwords',
        'It disables CloudTrail',
      ],
      answer: 'It lets a small role turn itself into an admin',
      explanation: 'So do policy-editing rights.',
      stepId: 'identity-comes-first',
    },
    {
      id: 'sec-cloud-identity-q5',
      prompt: 'Which setting stops SSRF from reading an EC2 server’s credentials?',
      options: ['Requiring IMDSv2 with a hop limit of 1', 'A public subnet', 'A bigger instance', 'Turning off CloudTrail'],
      answer: 'Requiring IMDSv2 with a hop limit of 1',
      explanation: 'That closes the metadata route the Capital One breach used.',
      stepId: 'common-aws-mistakes',
    },
    {
      id: 'sec-cloud-identity-q6',
      prompt: 'How do you reach a server without opening SSH to the internet?',
      options: ['Session Manager, with no open port', 'A longer SSH key', 'Port 2222 instead', 'A public IP with a password'],
      answer: 'Session Manager, with no open port',
      explanation: 'SSH open to 0.0.0.0/0 is a common mistake.',
      stepId: 'common-aws-mistakes',
    },
  ],
}
