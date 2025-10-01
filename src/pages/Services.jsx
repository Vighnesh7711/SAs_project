import React from 'react'

function Services() {
  return (
   <div className="container my-5">
      <div className="row align-items-center">
        <div className="col-md-6 mb-4 mb-md-0">
          <img
            src="imgs/service.jpg"
            alt="Our Services"
            className="img-fluid rounded shadow"
          />
        </div>

        <div className="col-md-6">
          <h2 className="mb-3">Our Services</h2>
          <p className="text-muted">
            At <strong>Cyberhub</strong>, At cyberhub Cybersecurity Academy, 
            we offer a comprehensive range of cybersecurity courses designed to equip you 
            with the skills needed to protect digital assets and combat cyber threats
             From foundational concepts to advanced techniques, our programs provide hands-on learning and real-world scenarios.
          </p>
          <p className="text-muted">
        Our expert instructors guide you through ethical hacking, network security, cloud protection, digital forensics, threat analysis, 
        and professional consulting, ensuring you gain practical knowledge to stay ahead in the rapidly evolving world of cybersecurity.
          </p>
          <button className="btn btn-success mt-3">Explore More</button>
        </div>
      </div>

      <div className="row mt-5">
        <div className="col-md-4 text-center mb-4">
          <img
            src="/imgs/p1.jpg"
            alt="Ethical Hacking"
            className="img-fluid mb-3"
          />
          <h4>Ethical Hacking</h4>
          <p className="text-muted">
            Learn how to think like a hacker to identify and fix security vulnerabilities before they can be exploited.
          </p>
        </div>
        <div className="col-md-4 text-center mb-4">
          <img
            src="/imgs/p2.jpg"
            alt="Network Security"
            className="img-fluid mb-3"
          />
          <h4>Network Security</h4>
          <p className="text-muted">
            Protect networks from unauthorized access, malware, and cyber threats with advanced security measures.
          </p>
        </div>
        <div className="col-md-4 text-center mb-4">
          <img
            src="/imgs/p3.jpg"
            alt="Cloud Security"
            className="img-fluid mb-3"
          />
          <h4>Cloud Security</h4>
          <p className="text-muted">
            Secure cloud environments and data, ensuring safe storage, access, and compliance.
          </p>
        </div>
      </div>

      <div className="row mt-4">
        <div className="col-md-4 text-center mb-4">
          <img
            src="/imgs/p4.jpg"
            alt="Digital Forensics"
            className="img-fluid mb-3"
          />
          <h4>Digital Forensics</h4>
          <p className="text-muted">
            Investigate cybercrimes by analyzing digital evidence and uncovering critical data.
          </p>
        </div>
        <div className="col-md-4 text-center mb-4">
          <img
            src="/imgs/p5.jpg"
            alt="Threat Analysis"
            className="img-fluid mb-3"
          />
          <h4>Threat Analysis</h4>
          <p className="text-muted">
            Identify, assess, and mitigate potential cyber threats to prevent security breaches.
          </p>
        </div>
        <div className="col-md-4 text-center mb-4">
          <img
            src="/imgs/p6.jpg"
            alt=" Consulting"
            className="img-fluid mb-3"
          />
          <h4>Consulting</h4>
          <p className="text-muted">
            Get expert guidance on implementing robust cybersecurity strategies tailored to your organization
          </p>
        </div>
      </div></div>
  )
}

export default Services