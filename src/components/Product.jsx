import React from 'react'

function Product(props) {
  return (
    <div>
      <div 
        className="card h-100 text-white" 
        style={{ width: "18rem", backgroundColor: "#212529", border: "none" }}
      >
        {/* Make image cover full width and remove gaps */}
        <img 
          src={props.imgSrc} 
          className="card-img-top" 
          alt={props.title} 
          style={{ marginBottom: "0", display: "block" }}
        />

        <div className="card-body">
          <h5 className="card-title">{props.title}</h5>
          <p className="card-text">{props.text}</p>
          <a href="#" className="btn btn-outline-light">{props.btnText}</a>
        </div>
      </div>
    </div>
  )
}

export default Product
