import { Workflow } from './types';

// ── Sample Workflow 1: New Contractor Onboarding (from assignment) ──

export const contractorOnboarding: Workflow = {
  id: 'workflow_001',
  name: 'New Contractor Onboarding',
  activities: [
    {
      id: 'step_1',
      title: 'Create contractor profile',
      description:
        'Create a profile for the new contractor in the workforce system.',
      owner: 'HR Coordinator',
      cost: 10,
      personnel: ['John', 'Mary', 'Steve'],
    },
    {
      id: 'step_2',
      title: 'Collect required documents',
      description: 'Collect documents from the contractor.',
      // Missing owner — intentional for AI to flag
      cost: 5,
      personnel: ['Steve'],
    },
    {
      id: 'step_3',
      title: 'Grant system access',
      description: 'Give the contractor access to internal systems.',
      owner: 'IT Admin',
      cost: 305, // Cost outlier — intentional
    },
    {
      id: 'step_4',
      title: 'Start work',
      description: 'Contractor begins work.',
      // Missing owner — intentional
      cost: 20,
      // Missing personnel — intentional
    },
  ],
  sequenceLines: [
    { id: 'seq_1', fromActivityId: 'step_1', toActivityId: 'step_2' },
    { id: 'seq_2', fromActivityId: 'step_2', toActivityId: 'step_3' },
    { id: 'seq_3', fromActivityId: 'step_3', toActivityId: 'step_4' },
  ],
};

// ── Sample Workflow 2: Invoice Approval Process ────────────────────

export const invoiceApproval: Workflow = {
  id: 'workflow_002',
  name: 'Invoice Approval Process',
  activities: [
    {
      id: 'inv_1',
      title: 'Receive invoice',
      description: 'Invoice is received from vendor via email or portal.',
      owner: 'Accounts Payable Clerk',
      cost: 5,
      personnel: ['Alice', 'Bob'],
    },
    {
      id: 'inv_2',
      title: 'Validate invoice details',
      description: 'Check invoice against purchase order and delivery receipt.',
      owner: 'Accounts Payable Clerk',
      cost: 15,
      personnel: ['Alice'],
    },
    {
      id: 'inv_3',
      title: 'Route for approval',
      description: '',  // Missing description — intentional
      owner: 'Accounts Payable Clerk',
      cost: 3,
      personnel: ['Alice'],
    },
    {
      id: 'inv_4',
      title: 'Manager approval',
      description: 'Manager reviews and approves the invoice for payment.',
      // Missing owner — intentional
      cost: 10,
      personnel: ['Charlie'],
    },
    {
      id: 'inv_5',
      title: 'Process payment',
      description: 'Execute payment to the vendor.',
      owner: 'Finance Director',
      cost: 500, // Cost outlier — intentional
      personnel: ['Dave', 'Alice'],
    },
    {
      id: 'inv_6',
      title: 'Archive invoice',
      description: 'Store the processed invoice in the document management system.',
      owner: 'Accounts Payable Clerk',
      cost: 2,
      personnel: ['Alice'],
    },
    {
      id: 'inv_7',
      title: 'Audit compliance check',
      description: 'Periodic audit of processed invoices for compliance.',
      owner: 'Internal Auditor',
      cost: 50,
      // No personnel — intentional
    },
  ],
  sequenceLines: [
    { id: 'seq_inv_1', fromActivityId: 'inv_1', toActivityId: 'inv_2' },
    { id: 'seq_inv_2', fromActivityId: 'inv_2', toActivityId: 'inv_3' },
    { id: 'seq_inv_3', fromActivityId: 'inv_3', toActivityId: 'inv_4' },
    { id: 'seq_inv_4', fromActivityId: 'inv_4', toActivityId: 'inv_5' },
    { id: 'seq_inv_5', fromActivityId: 'inv_5', toActivityId: 'inv_6' },
    // inv_7 is orphaned — not connected to the main flow — intentional
  ],
};

// ── Sample Workflow 3: Employee Offboarding ────────────────────────

export const employeeOffboarding: Workflow = {
  id: 'workflow_003',
  name: 'Employee Offboarding',
  activities: [
    {
      id: 'off_1',
      title: 'Initiate offboarding',
      description: 'HR initiates the offboarding process after resignation notice.',
      owner: 'HR Manager',
      cost: 15,
      personnel: ['Lisa'],
    },
    {
      id: 'off_2',
      title: 'Revoke system access',
      description: 'Disable all system accounts and access credentials.',
      owner: 'IT Admin',
      cost: 25,
      personnel: ['Mike', 'Lisa'],
    },
    {
      id: 'off_3',
      title: 'Collect company assets',
      description: 'Retrieve laptop, badge, keys, and other company property.',
      // Missing owner — intentional
      cost: 10,
      personnel: ['Mike'],
    },
    {
      id: 'off_4',
      title: 'Knowledge transfer',
      description: 'Employee documents and transfers knowledge to team members.',
      owner: 'Team Lead',
      cost: 200, // Cost outlier — intentional
      personnel: ['Lisa', 'Mike', 'Sarah', 'Tom', 'Jake'],
    },
    {
      id: 'off_5',
      title: 'Conduct exit interview',
      description: 'HR conducts a structured exit interview.',
      owner: 'HR Manager',
      cost: 30,
      personnel: ['Lisa'],
    },
    {
      id: 'off_6',
      title: 'Process final payroll',
      description: 'Calculate and process final payment including PTO balance.',
      owner: 'Payroll Specialist',
      cost: 40,
      personnel: ['Nancy'],
    },
    {
      id: 'off_7',
      title: 'Update org chart',
      description: '',  // Missing description — intentional
      owner: 'HR Coordinator',
      cost: 5,
    },
    {
      id: 'off_8',
      title: 'Send farewell communication',
      description: 'Send company-wide farewell announcement.',
      cost: 2,  // Missing owner — intentional
    },
  ],
  sequenceLines: [
    { id: 'seq_off_1', fromActivityId: 'off_1', toActivityId: 'off_2' },
    { id: 'seq_off_2', fromActivityId: 'off_1', toActivityId: 'off_3' },
    { id: 'seq_off_3', fromActivityId: 'off_1', toActivityId: 'off_4' },
    { id: 'seq_off_4', fromActivityId: 'off_2', toActivityId: 'off_5' },
    { id: 'seq_off_5', fromActivityId: 'off_3', toActivityId: 'off_5' },
    { id: 'seq_off_6', fromActivityId: 'off_4', toActivityId: 'off_5' },
    { id: 'seq_off_7', fromActivityId: 'off_5', toActivityId: 'off_6' },
    { id: 'seq_off_8', fromActivityId: 'off_6', toActivityId: 'off_7' },
    // off_8 is disconnected — intentional orphan
  ],
};

// ── Export all workflows ───────────────────────────────────────────

export const sampleWorkflows: Workflow[] = [
  contractorOnboarding,
  invoiceApproval,
  employeeOffboarding,
];

export function getWorkflowById(id: string): Workflow | undefined {
  return sampleWorkflows.find((w) => w.id === id);
}
