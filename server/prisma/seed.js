import bcrypt from 'bcryptjs';

export async function seedDatabase(prisma) {
  const hash = (pw) => bcrypt.hashSync(pw, 10);

  // ─── Vendors ───
  await prisma.vendor.createMany({ data: [
    { id: 'vendor-1', code: 'VND-0001', name: 'TechSupply India', category: '["IT Equipment","Software"]', status: 'active', rating: 4.5, contactPerson: 'Vikram Singh', email: 'sales@techsupply.in', phone: '+91 22 4567 8901', address: '{"line1":"401, Cyber Tower","city":"Mumbai","state":"Maharashtra","pin":"400001"}', gstNumber: '27AABCT1234F1ZP', panNumber: 'AABCT1234F' },
    { id: 'vendor-2', code: 'VND-0002', name: 'OfficeWorld Solutions', category: '["Office Supplies","Furniture"]', status: 'active', rating: 4.2, contactPerson: 'Sneha Patel', email: 'orders@officeworld.in', phone: '+91 22 5678 9012', address: '{"line1":"12, Commerce House","city":"Pune","state":"Maharashtra","pin":"411001"}', gstNumber: '27AABCO5678G1ZQ', panNumber: 'AABCO5678G' },
    { id: 'vendor-3', code: 'VND-0003', name: 'CloudNet Services', category: '["Cloud Services","Networking"]', status: 'active', rating: 4.8, contactPerson: 'Ravi Kumar', email: 'enterprise@cloudnet.in', phone: '+91 80 6789 0123', address: '{"line1":"Tech Park","city":"Bangalore","state":"Karnataka","pin":"560001"}', gstNumber: '29AABCC9012H1ZR', panNumber: 'AABCC9012H' },
    { id: 'vendor-4', code: 'VND-0004', name: 'PrintPro Graphics', category: '["Printing","Marketing"]', status: 'active', rating: 3.8, contactPerson: 'Meena Iyer', email: 'info@printpro.in', phone: '+91 44 7890 1234', address: '{"line1":"45, Mount Road","city":"Chennai","state":"Tamil Nadu","pin":"600002"}', gstNumber: '33AABCP3456I1ZS', panNumber: 'AABCP3456I' },
    { id: 'vendor-5', code: 'VND-0005', name: 'SecureIT Solutions', category: '["Security","IT Services"]', status: 'active', rating: 4.6, contactPerson: 'Arjun Nair', email: 'sales@secureit.in', phone: '+91 40 8901 2345', address: '{"line1":"HITEC City","city":"Hyderabad","state":"Telangana","pin":"500081"}', gstNumber: '36AABCS7890J1ZT', panNumber: 'AABCS7890J' },
    { id: 'vendor-6', code: 'VND-0006', name: 'GreenOffice Supplies', category: '["Office Supplies","Eco Products"]', status: 'inactive', rating: 3.5, contactPerson: 'Pooja Gupta', email: 'contact@greenoffice.in', phone: '+91 11 9012 3456', address: '{"line1":"Connaught Place","city":"Delhi","state":"Delhi","pin":"110001"}', gstNumber: '07AABCG2345K1ZU', panNumber: 'AABCG2345K' },
    { id: 'vendor-7', code: 'VND-0007', name: 'DataSecure Analytics', category: '["Data Analytics","Consulting"]', status: 'pending', rating: 0, contactPerson: 'Kiran Rao', email: 'hello@datasecure.in', phone: '+91 20 0123 4567', address: '{"line1":"Hinjewadi","city":"Pune","state":"Maharashtra","pin":"411057"}', gstNumber: '27AABCD6789L1ZV', panNumber: 'AABCD6789L' },
    { id: 'vendor-8', code: 'VND-0008', name: 'FurniCraft India', category: '["Furniture","Interior Design"]', status: 'active', rating: 4.0, contactPerson: 'Deepak Joshi', email: 'sales@furnicraft.in', phone: '+91 79 1234 5678', address: '{"line1":"SG Highway","city":"Ahmedabad","state":"Gujarat","pin":"380054"}', gstNumber: '24AABCF0123M1ZW', panNumber: 'AABCF0123M' },
    { id: 'vendor-9', code: 'VND-0009', name: 'Nexus Logistics', category: '["Logistics","Shipping"]', status: 'active', rating: 4.9, contactPerson: 'Rahul Sharma', email: 'quotes@nexuslogistics.com', phone: '+91 98 7654 3210', address: '{"line1":"Logistics Park","city":"Navi Mumbai","state":"Maharashtra","pin":"400705"}', gstNumber: '27NEXUS0009X1Z1', panNumber: 'NEXUS0009X' },
    { id: 'vendor-10', code: 'VND-0010', name: 'Stellar Cleaning Co.', category: '["Facility Management","Cleaning"]', status: 'active', rating: 4.1, contactPerson: 'Priya Desai', email: 'admin@stellarclean.in', phone: '+91 99 8877 6655', address: '{"line1":"102, Sunrise Towers","city":"Gurugram","state":"Haryana","pin":"122001"}', gstNumber: '06STELL0010Y1Z2', panNumber: 'STELL0010Y' },
    { id: 'vendor-11', code: 'VND-0011', name: 'Apex Catering Services', category: '["Food & Beverage","Catering"]', status: 'pending', rating: 0, contactPerson: 'Amit Kumar', email: 'info@apexcatering.in', phone: '+91 88 9900 1122', address: '{"line1":"Food Court, Cyber City","city":"Gurugram","state":"Haryana","pin":"122002"}', gstNumber: '06APEXC0011Z1Z3', panNumber: 'APEXC0011Z' },
    { id: 'vendor-12', code: 'VND-0012', name: 'Quantum Cloud Solutions', category: '["Cloud Services","SaaS"]', status: 'active', rating: 4.7, contactPerson: 'Siddharth Bose', email: 'sales@quantumcloud.co', phone: '+91 80 4433 2211', address: '{"line1":"Koramangala 4th Block","city":"Bangalore","state":"Karnataka","pin":"560034"}', gstNumber: '29QUANT0012W1Z4', panNumber: 'QUANT0012W' },
  ]});

  // ─── Users ───
  await prisma.user.createMany({ data: [
    { id: 'user-1', name: 'Priya Sharma', email: 'admin@vendorbridge.com', password: hash('admin123'), role: 'admin', isVerified: true },
    { id: 'user-2', name: 'Rahul Mehta', email: 'officer@vendorbridge.com', password: hash('officer123'), role: 'procurement_officer', isVerified: true },
    { id: 'user-3', name: 'Anita Desai', email: 'manager@vendorbridge.com', password: hash('manager123'), role: 'manager', isVerified: true },
    { id: 'user-4', name: 'Vikram Singh', email: 'vendor@techsupply.com', password: hash('vendor123'), role: 'vendor', vendorId: 'vendor-1', isVerified: true },
  ]});

  // ─── RFQs ───
  await prisma.rFQ.createMany({ data: [
    { id: 'rfq-1', number: 'RFQ-2024-0001', title: 'Laptop Procurement for IT Department', category: 'Products', description: 'Procurement of high-performance laptops', priority: 'high', status: 'open', submissionDeadline: new Date('2024-01-20'), budgetEstimate: 1500000, lineItems: JSON.stringify([{id:'li-1',name:'Business Laptop 14"',description:'i7, 16GB RAM, 512GB SSD',qty:25,unit:'Pcs',estPrice:45000},{id:'li-2',name:'Laptop Bag',description:'Premium carry bag',qty:25,unit:'Pcs',estPrice:2000}]), vendors: '["vendor-1","vendor-3","vendor-5"]', createdBy: 'user-2' },
    { id: 'rfq-2', number: 'RFQ-2024-0002', title: 'Office Chair Purchase', category: 'Products', description: 'Ergonomic office chairs for new office', priority: 'medium', status: 'open', submissionDeadline: new Date('2024-01-25'), budgetEstimate: 500000, lineItems: JSON.stringify([{id:'li-3',name:'Ergonomic Office Chair',description:'Mesh back, adjustable',qty:50,unit:'Pcs',estPrice:8000},{id:'li-4',name:'Chair Mat',description:'Anti-static floor mat',qty:50,unit:'Pcs',estPrice:1500}]), vendors: '["vendor-2","vendor-8"]', createdBy: 'user-2' },
    { id: 'rfq-3', number: 'RFQ-2024-0003', title: 'Cloud Infrastructure Setup', category: 'Services', description: 'AWS/Azure cloud migration services', priority: 'urgent', status: 'awarded', submissionDeadline: new Date('2024-01-15'), budgetEstimate: 3000000, lineItems: JSON.stringify([{id:'li-5',name:'Cloud Migration Service',description:'Full infra migration',qty:1,unit:'Set',estPrice:2000000},{id:'li-6',name:'Annual Support Plan',description:'24x7 support',qty:1,unit:'Set',estPrice:800000}]), vendors: '["vendor-3","vendor-5","vendor-12"]', createdBy: 'user-2' },
    { id: 'rfq-4', number: 'RFQ-2024-0004', title: 'Marketing Collateral Printing', category: 'Services', description: 'Annual marketing material print run', priority: 'low', status: 'draft', submissionDeadline: new Date('2024-02-01'), budgetEstimate: 200000, lineItems: JSON.stringify([{id:'li-7',name:'Brochures A4',description:'Full color, glossy',qty:5000,unit:'Pcs',estPrice:15},{id:'li-8',name:'Business Cards',description:'Premium 300gsm',qty:2000,unit:'Pcs',estPrice:5}]), vendors: '["vendor-4"]', createdBy: 'user-2' },
    { id: 'rfq-5', number: 'RFQ-2024-0005', title: 'Security Audit & Penetration Testing', category: 'Services', description: 'Annual security assessment', priority: 'high', status: 'closed', submissionDeadline: new Date('2024-01-10'), budgetEstimate: 800000, lineItems: JSON.stringify([{id:'li-9',name:'Vulnerability Assessment',description:'Full infra scan',qty:1,unit:'Set',estPrice:300000},{id:'li-10',name:'Penetration Testing',description:'Web + Mobile + API',qty:1,unit:'Set',estPrice:500000}]), vendors: '["vendor-5","vendor-7"]', createdBy: 'user-1' },
    { id: 'rfq-6', number: 'RFQ-2024-0006', title: 'Office Stationery Q1 2024', category: 'Products', description: 'Quarterly stationery procurement', priority: 'low', status: 'open', submissionDeadline: new Date('2024-01-28'), budgetEstimate: 50000, lineItems: JSON.stringify([{id:'li-11',name:'A4 Paper Ream',description:'75gsm copier paper',qty:200,unit:'Pcs',estPrice:200},{id:'li-12',name:'Pen Box',description:'Blue ballpoint, box of 50',qty:10,unit:'Box',estPrice:300}]), vendors: '["vendor-2","vendor-6"]', createdBy: 'user-2' },
    { id: 'rfq-7', number: 'RFQ-2024-0007', title: 'Global Logistics Contract', category: 'Services', description: 'Annual shipping and logistics handling', priority: 'medium', status: 'open', submissionDeadline: new Date('2024-03-01'), budgetEstimate: 2500000, lineItems: JSON.stringify([{id:'li-13',name:'Domestic Shipping Package',description:'Up to 5kg',qty:10000,unit:'Pcs',estPrice:150},{id:'li-14',name:'International Freight',description:'Per Tonne',qty:50,unit:'Ton',estPrice:20000}]), vendors: '["vendor-9"]', createdBy: 'user-2' },
    { id: 'rfq-8', number: 'RFQ-2024-0008', title: 'Deep Cleaning Services', category: 'Services', description: 'Monthly deep cleaning of 3 branch offices', priority: 'low', status: 'open', submissionDeadline: new Date('2024-02-15'), budgetEstimate: 120000, lineItems: JSON.stringify([{id:'li-15',name:'Branch Cleaning',description:'Full deep clean per branch',qty:12,unit:'Month',estPrice:10000}]), vendors: '["vendor-10"]', createdBy: 'user-3' },
    { id: 'rfq-9', number: 'RFQ-2024-0009', title: 'Annual Corporate Event Catering', category: 'Services', description: 'Catering for 500 pax', priority: 'medium', status: 'awarded', submissionDeadline: new Date('2024-01-10'), budgetEstimate: 800000, lineItems: JSON.stringify([{id:'li-16',name:'Lunch Buffet',description:'Premium menu',qty:500,unit:'Pax',estPrice:1500}]), vendors: '["vendor-11"]', createdBy: 'user-3' },
  ]});

  // ─── Quotations ───
  await prisma.quotation.createMany({ data: [
    { id: 'qt-1', ref: 'QT-2024-0001', rfqId: 'rfq-1', vendorId: 'vendor-1', status: 'submitted', lineItems: JSON.stringify([{itemId:'li-1',unitPrice:43500,gstPercent:18},{itemId:'li-2',unitPrice:1800,gstPercent:18}]), deliveryTimeline: 'Within 15 days', terms: 'Net 30', submittedAt: new Date('2024-01-14T10:30:00Z') },
    { id: 'qt-2', ref: 'QT-2024-0002', rfqId: 'rfq-1', vendorId: 'vendor-3', status: 'submitted', lineItems: JSON.stringify([{itemId:'li-1',unitPrice:44000,gstPercent:18},{itemId:'li-2',unitPrice:2200,gstPercent:18}]), deliveryTimeline: 'Within 7 days', terms: 'Net 15', submittedAt: new Date('2024-01-15T14:00:00Z') },
    { id: 'qt-3', ref: 'QT-2024-0003', rfqId: 'rfq-1', vendorId: 'vendor-5', status: 'submitted', lineItems: JSON.stringify([{itemId:'li-1',unitPrice:46000,gstPercent:18},{itemId:'li-2',unitPrice:1500,gstPercent:18}]), deliveryTimeline: 'Within 30 days', terms: 'Net 45', submittedAt: new Date('2024-01-16T09:00:00Z') },
    { id: 'qt-4', ref: 'QT-2024-0004', rfqId: 'rfq-2', vendorId: 'vendor-2', status: 'submitted', lineItems: JSON.stringify([{itemId:'li-3',unitPrice:7500,gstPercent:18},{itemId:'li-4',unitPrice:1200,gstPercent:18}]), deliveryTimeline: 'Within 7 days', terms: 'Net 30', submittedAt: new Date('2024-01-16T11:00:00Z') },
    { id: 'qt-5', ref: 'QT-2024-0005', rfqId: 'rfq-2', vendorId: 'vendor-8', status: 'submitted', lineItems: JSON.stringify([{itemId:'li-3',unitPrice:8200,gstPercent:18},{itemId:'li-4',unitPrice:1400,gstPercent:18}]), deliveryTimeline: 'Within 15 days', terms: 'Net 30', submittedAt: new Date('2024-01-17T16:00:00Z') },
    { id: 'qt-6', ref: 'QT-2024-0006', rfqId: 'rfq-3', vendorId: 'vendor-12', status: 'awarded', lineItems: JSON.stringify([{itemId:'li-5',unitPrice:1850000,gstPercent:18},{itemId:'li-6',unitPrice:750000,gstPercent:18}]), deliveryTimeline: 'Within 30 days', terms: 'Net 30', submittedAt: new Date('2024-01-12T10:00:00Z') },
    { id: 'qt-7', ref: 'QT-2024-0007', rfqId: 'rfq-3', vendorId: 'vendor-5', status: 'rejected', lineItems: JSON.stringify([{itemId:'li-5',unitPrice:2100000,gstPercent:18},{itemId:'li-6',unitPrice:900000,gstPercent:18}]), deliveryTimeline: 'Within 45 days', terms: 'Net 60', submittedAt: new Date('2024-01-13T14:00:00Z') },
    { id: 'qt-8', ref: 'QT-2024-0008', rfqId: 'rfq-5', vendorId: 'vendor-5', status: 'submitted', lineItems: JSON.stringify([{itemId:'li-9',unitPrice:280000,gstPercent:18},{itemId:'li-10',unitPrice:480000,gstPercent:18}]), deliveryTimeline: 'Within 15 days', terms: 'Net 30', submittedAt: new Date('2024-01-08T10:00:00Z') },
    { id: 'qt-9', ref: 'QT-2024-0009', rfqId: 'rfq-5', vendorId: 'vendor-7', status: 'submitted', lineItems: JSON.stringify([{itemId:'li-9',unitPrice:320000,gstPercent:18},{itemId:'li-10',unitPrice:520000,gstPercent:18}]), deliveryTimeline: 'Within 30 days', terms: 'Net 45', submittedAt: new Date('2024-01-09T11:00:00Z') },
    { id: 'qt-10', ref: 'QT-2024-0010', rfqId: 'rfq-6', vendorId: 'vendor-2', status: 'submitted', lineItems: JSON.stringify([{itemId:'li-11',unitPrice:185,gstPercent:12},{itemId:'li-12',unitPrice:280,gstPercent:12}]), deliveryTimeline: 'Within 3 days', terms: 'Net 15', submittedAt: new Date('2024-01-18T09:00:00Z') },
    { id: 'qt-11', ref: 'QT-2024-0011', rfqId: 'rfq-9', vendorId: 'vendor-11', status: 'awarded', lineItems: JSON.stringify([{itemId:'li-16',unitPrice:1450,gstPercent:18}]), deliveryTimeline: 'Date of Event', terms: '50% Advance', submittedAt: new Date('2024-01-12T09:00:00Z') },
  ]});

  // ─── Approvals ───
  await prisma.approval.createMany({ data: [
    { id: 'apr-1', type: 'quotation_award', referenceId: 'qt-1', status: 'pending', amount: 1338750, requestedBy: 'user-2', assignedTo: 'user-3', comments: 'Best price + fastest delivery' },
    { id: 'apr-2', type: 'quotation_award', referenceId: 'qt-4', status: 'approved', amount: 513000, requestedBy: 'user-2', assignedTo: 'user-3' },
    { id: 'apr-3', type: 'quotation_award', referenceId: 'qt-6', status: 'approved', amount: 3068000, requestedBy: 'user-2', assignedTo: 'user-1' },
    { id: 'apr-4', type: 'quotation_award', referenceId: 'qt-8', status: 'rejected', amount: 896400, requestedBy: 'user-1', assignedTo: 'user-3', comments: 'Over budget, re-negotiate' },
    { id: 'apr-5', type: 'quotation_award', referenceId: 'qt-11', status: 'approved', amount: 725000, requestedBy: 'user-3', assignedTo: 'user-1', comments: 'Approved for annual event' },
  ]});

  // ─── Purchase Orders ───
  await prisma.purchaseOrder.createMany({ data: [
    { id: 'po-1', number: 'PO-2024-0001', rfqId: 'rfq-3', rfqNumber: 'RFQ-2024-0003', vendorId: 'vendor-12', status: 'delivered', deliveryDate: new Date('2024-02-14'), amount: 3068000, lineItems: JSON.stringify([{name:'Cloud Migration Service',qty:1,unit:'Set',unitPrice:1850000,gstPercent:18},{name:'Annual Support Plan',qty:1,unit:'Set',unitPrice:750000,gstPercent:18}]), terms: 'Net 30 payment terms', createdBy: 'user-2' },
    { id: 'po-2', number: 'PO-2024-0002', rfqId: 'rfq-2', rfqNumber: 'RFQ-2024-0002', vendorId: 'vendor-2', status: 'issued', deliveryDate: new Date('2024-01-26'), amount: 513000, lineItems: JSON.stringify([{name:'Ergonomic Office Chair',qty:50,unit:'Pcs',unitPrice:7500,gstPercent:18},{name:'Chair Mat',qty:50,unit:'Pcs',unitPrice:1200,gstPercent:18}]), terms: 'Net 30 payment terms', createdBy: 'user-2' },
    { id: 'po-3', number: 'PO-2024-0003', vendorId: 'vendor-1', status: 'acknowledged', deliveryDate: new Date('2024-01-20'), amount: 185000, lineItems: JSON.stringify([{name:'Network Switch 24-Port',qty:5,unit:'Pcs',unitPrice:28000,gstPercent:18},{name:'Cat6 Cable Box',qty:10,unit:'Box',unitPrice:3500,gstPercent:18}]), terms: 'Net 15', createdBy: 'user-2' },
    { id: 'po-4', number: 'PO-2024-0004', vendorId: 'vendor-4', status: 'draft', amount: 85000, lineItems: JSON.stringify([{name:'Company Brochures',qty:5000,unit:'Pcs',unitPrice:12,gstPercent:18},{name:'Business Cards',qty:2000,unit:'Pcs',unitPrice:4,gstPercent:18}]), createdBy: 'user-2' },
    { id: 'po-5', number: 'PO-2024-0005', rfqId: 'rfq-9', rfqNumber: 'RFQ-2024-0009', vendorId: 'vendor-11', status: 'issued', amount: 725000, lineItems: JSON.stringify([{name:'Lunch Buffet',qty:500,unit:'Pax',unitPrice:1450,gstPercent:18}]), createdBy: 'user-3' },
    { id: 'po-6', number: 'PO-2024-0006', vendorId: 'vendor-9', status: 'delivered', amount: 150000, lineItems: JSON.stringify([{name:'Adhoc Freight Charges',qty:1,unit:'Lot',unitPrice:150000,gstPercent:18}]), createdBy: 'user-2' },
  ]});

  // ─── Invoices ───
  await prisma.invoice.createMany({ data: [
    { id: 'inv-1', number: 'INV-2024-0001', poId: 'po-1', vendorId: 'vendor-12', status: 'paid', amount: 3068000, lineItems: JSON.stringify([{name:'Cloud Migration Service',qty:1,unit:'Set',unitPrice:1850000,gstPercent:18},{name:'Annual Support Plan',qty:1,unit:'Set',unitPrice:750000,gstPercent:18}]) },
    { id: 'inv-2', number: 'INV-2024-0002', poId: 'po-3', vendorId: 'vendor-1', status: 'sent', amount: 185000, lineItems: JSON.stringify([{name:'Network Switch 24-Port',qty:5,unit:'Pcs',unitPrice:28000,gstPercent:18},{name:'Cat6 Cable Box',qty:10,unit:'Box',unitPrice:3500,gstPercent:18}]) },
    { id: 'inv-3', number: 'INV-2024-0003', poId: 'po-2', vendorId: 'vendor-2', status: 'sent', amount: 513000, lineItems: JSON.stringify([{name:'Ergonomic Office Chair',qty:50,unit:'Pcs',unitPrice:7500,gstPercent:18},{name:'Chair Mat',qty:50,unit:'Pcs',unitPrice:1200,gstPercent:18}]) },
    { id: 'inv-4', number: 'INV-2024-0004', poId: 'po-6', vendorId: 'vendor-9', status: 'paid', amount: 150000, lineItems: JSON.stringify([{name:'Adhoc Freight Charges',qty:1,unit:'Lot',unitPrice:150000,gstPercent:18}]) },
  ]});

  // ─── Activity Logs ───
  const actions = ['created', 'updated', 'submitted', 'approved', 'rejected', 'generated'];
  const types = ['RFQ', 'Quotation', 'PO', 'Invoice', 'Vendor', 'Approval'];
  for (let i = 0; i < 25; i++) {
    await prisma.activityLog.create({ data: {
      userId: `user-${(i % 4) + 1}`,
      action: actions[i % actions.length],
      entityType: types[i % types.length],
      entityId: `entity-${i + 1}`,
      entityRef: `REF-${i + 1}`,
      details: `Demo activity ${i + 1}`,
      ipAddress: `192.168.1.${Math.floor(Math.random() * 254) + 1}`,
    }});
  }

  // ─── Notifications ───
  await prisma.notification.createMany({ data: [
    { type: 'quotation', title: 'New Quotation Received', message: 'TechSupply submitted quotation for Laptop Procurement', link: '/rfq/rfq-1' },
    { type: 'approval', title: 'Approval Required', message: 'Quotation award for RFQ-2024-0001 needs your approval', link: '/approvals/apr-1' },
    { type: 'po', title: 'PO Approved', message: 'PO for Office Chair Purchase has been approved', link: '/orders/po-2', read: true },
    { type: 'invoice', title: 'Invoice Generated', message: 'Invoice INV-2024-0002 generated for TechSupply PO', link: '/orders/po-3' },
    { type: 'rfq', title: 'RFQ Deadline Approaching', message: 'RFQ-2024-0001 deadline is in 24 hours', link: '/rfq/rfq-1' },
    { type: 'po', title: 'PO Delivered', message: 'Nexus Logistics PO-2024-0006 marked as delivered', link: '/orders/po-6' },
  ]});
}
