import type { TechnicalTopic } from '../../../catalogue/types'
import { boardVisual } from '../../../visuals/Board'
import { timelineVisual } from '../../../visuals/Timeline'

/**
 * Built from docs/source/Tech Stack/AWS/AWS on a small budget masterclass.md,
 * its opening and Part 1, with Questions from its interview bank, Q1–7
 * (ADR-0001). Nothing here may contradict them; new facts go back into them.
 */

const board = boardVisual({
  mindset: {
    title: 'The budget mindset',
    items: [
      { id: 'per-request', name: 'Pay per request', detail: 'Lambda, API Gateway, DynamoDB, S3', holds: '1', tone: 'green' },
      { id: 'per-hour', name: 'Avoid idle hourly bills', detail: 'NAT, load balancers, idle RDS, IPv4', holds: '2', tone: 'rose' },
      { id: 'off', name: 'Turn things off', detail: 'A dev DB stopped overnight costs a third', holds: '3', tone: 'blue' },
      { id: 'alarms', name: 'Alarms before building', detail: 'The bill can’t be fixed after the fact', holds: '4', tone: 'orange' },
    ],
    caption: 'You can run a full-stack app for a few dollars a month, or spend $100 by accident on a NAT gateway.',
  },
  checklist: {
    title: 'Account checklist',
    items: [
      { id: 'root', name: 'Lock the root user', detail: 'MFA, no access keys: billing only', tone: 'rose' },
      { id: 'identity', name: 'IAM Identity Center', detail: 'An admin user; aws configure sso', tone: 'blue' },
      { id: 'keys', name: 'No long-lived keys', detail: 'OIDC for CI; roles for apps', tone: 'violet' },
      { id: 'budgets', name: 'Budgets + anomaly detection', detail: 'Alerts at 50%, 80%, 100%', tone: 'green' },
      { id: 'region', name: 'One home region', detail: 'Set as the CLI default', tone: 'orange' },
    ],
    caption: 'Enable CloudTrail too: the default event history is free for 90 days.',
  },
})

const timeline = timelineVisual({
  'free-tier': {
    title: 'The free plan',
    ends: ['sign-up', '6 months'],
    events: [
      { id: 'credits', at: 0.04, label: 'US$100 credit', tone: 'green' },
      { id: 'more', at: 0.3, label: '+ up to $100', detail: 'for activities', tone: 'green' },
      { id: 'end', at: 0.96, label: 'plan ends', detail: 'upgrade or close', tone: 'orange' },
    ],
    ranges: [{ id: 'free', from: 0.04, to: 0.96, label: 'no charges at all', tone: 'blue' }],
    caption: 'For accounts created after 15 July 2025. Always-free limits (Lambda, DynamoDB, CloudFront…) apply on both plans.',
  },
})

export const awsAccountSetup: TechnicalTopic = {
  kind: 'technical',
  id: 'aws-account-setup',
  title: 'Setting Up an AWS Account Safely',
  summary: 'The budget mindset, the free plan, locking down root, budgets and alerts, tags, and leaked keys.',
  steps: [
    {
      id: 'mindset',
      heading: 'The budget mindset',
      explanation:
        'Ask of every service how it bills: **per request** (cheap when idle), **per hour** (costs money at zero traffic) or **per GB**. Prices here are approximate us-east-1 rates; Sydney and Melbourne are usually 10–30% higher. Confirm in the Pricing Calculator.',
      illustration: { kind: 'visual', visual: board },
    },
    {
      id: 'free-tier',
      heading: 'The free tier',
      explanation:
        'New accounts get credits and a choice. The **free plan** charges nothing for up to 6 months or until credits run out, blocks some expensive services, and closes at the end unless you upgrade. The **paid plan** has full access, with the credits applied first.',
      illustration: { kind: 'visual', visual: timeline },
    },
    {
      id: 'checklist',
      heading: 'The setup checklist',
      explanation:
        'A personal account goes wrong in two ways: a **leaked access key** (someone mines crypto on your card) and a **forgotten resource**. Thirty minutes of setup prevents both.',
      illustration: { kind: 'visual', visual: board },
    },
    {
      id: 'budget-actions',
      heading: 'Budget actions and tags',
      explanation:
        'Budgets only **alert** by default. A budget action can apply a deny policy, or stop EC2 and RDS instances, when a threshold is crossed: cheap insurance for a learning account.\n\nTag every resource with `project` and activate it as a cost allocation tag, so Cost Explorer shows what each project costs.',
      illustration: {
        kind: 'code',
        language: 'shell',
        source: `aws configure sso                    # short-lived credentials, no keys
aws ec2 create-tags --resources i-0abc123 \\
  --tags Key=project,Value=orders-demo`,
      },
    },
    {
      id: 'leaked-key',
      heading: 'If a key leaks',
      explanation:
        'AWS scans public GitHub for leaked keys and may email you and attach a quarantine policy. Deactivate and delete the key **immediately**, check CloudTrail and billing in **every region** for resources you didn’t create, delete them, and open a support case: AWS often waives charges when you act fast.',
      callout: { kind: 'watch-out', text: 'The attacker won’t stay in your home region. Check them all.' },
      illustration: {
        kind: 'code',
        language: 'shell',
        source: `aws iam update-access-key --access-key-id AKIA… --status Inactive --user-name me
aws iam delete-access-key --access-key-id AKIA… --user-name me
# then: CloudTrail + Billing in every region, then a support case`,
      },
    },
  ],
  questions: [
    {
      id: 'aws-acct-billing-model',
      prompt: 'Which billing model costs money even at zero traffic?',
      options: ['Per GB stored, when empty', 'Per hour', 'Per request', 'Free tier'],
      answer: 'Per hour',
      explanation: 'NAT gateways, load balancers and idle databases bill every hour.',
      stepId: 'mindset',
    },
    {
      id: 'aws-acct-free-plan',
      prompt: 'What happens at the end of the free plan if you don’t upgrade?',
      options: ['It converts to paid automatically', 'Nothing', 'The account closes', 'Credits renew'],
      answer: 'The account closes',
      explanation: 'The paid plan applies the same credits first.',
      stepId: 'free-tier',
    },
    {
      id: 'aws-acct-root',
      prompt: 'What should the root user be used for?',
      options: ['Daily admin work', 'CI deployments', 'Only billing and account settings, with MFA and no access keys', 'Running applications'],
      answer: 'Only billing and account settings, with MFA and no access keys',
      explanation: 'Use an Identity Center user for everything else.',
      stepId: 'checklist',
    },
    {
      id: 'aws-acct-ci-keys',
      prompt: 'How should GitHub Actions deploy to AWS?',
      options: ['Access keys stored as secrets', 'The root user', 'OIDC federation to assume an IAM role', 'A shared IAM user'],
      answer: 'OIDC federation to assume an IAM role',
      explanation: 'No long-lived keys anywhere.',
      stepId: 'checklist',
    },
    {
      id: 'aws-acct-budget-alert',
      prompt: 'Does an AWS Budget stop spending when it is exceeded?',
      options: ['No, it only alerts unless you add a budget action', 'Yes, always', 'Only for EC2', 'Only on the free plan'],
      answer: 'No, it only alerts unless you add a budget action',
      explanation: 'An action can deny new resources or stop instances.',
      stepId: 'budget-actions',
    },
    {
      id: 'aws-acct-tags',
      prompt: 'How do you see what each project costs?',
      options: ['You can’t', 'One account per resource', 'Tag resources with project and activate it as a cost allocation tag', 'Read CloudTrail'],
      answer: 'Tag resources with project and activate it as a cost allocation tag',
      explanation: 'Cost Explorer can then group by that tag.',
      stepId: 'budget-actions',
    },
    {
      id: 'aws-acct-leak',
      prompt: 'You pushed an access key to a public repo. What first?',
      options: ['Wait for AWS to email', 'Deactivate and delete the key immediately', 'Make the repo private', 'Delete the commit'],
      answer: 'Deactivate and delete the key immediately',
      explanation: 'Then check every region and open a support case.',
      stepId: 'leaked-key',
    },
  ],
}
